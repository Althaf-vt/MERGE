import { randomBytes } from 'crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { CHAT_FACADE, IChatFacade } from '../../../chat/application/interfaces/chat-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { REPORT_ERROR_MESSAGES } from '../../domain/constants/report-error-messages.constant';
import { REPORT_POLICY, REPORT_TIME_MS } from '../../domain/constants/report.constants';
import { Report } from '../../domain/entities/report.entity';
import { ReportClaimStatus, ReporterTrustTier, ReportSource } from '../../domain/enums/report.enums';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { ReportEvidenceEntry } from '../../domain/interfaces/report.types';
import { CreateReportDto } from '../dtos/create-report.dto';
import { CreateReportResponseDto } from '../dtos/report-response.dto';
import { IReportAiTriagePort, REPORT_AI_TRIAGE_PORT } from '../interfaces/report-ai-triage.port';
import { IReportEvidenceStoragePort, REPORT_EVIDENCE_STORAGE_PORT } from '../interfaces/report-evidence-storage.port';
import { CreateReportCommand, ICreateReportUseCase } from '../interfaces/report-use-cases.interface';
import { ReportDtoMapper } from '../mappers/report-dto.mapper';

@Injectable()
export class CreateReportUseCase implements ICreateReportUseCase {
  private readonly _logger = new Logger(CreateReportUseCase.name);

  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: IReportRepository,
    @Inject(REPORT_EVIDENCE_STORAGE_PORT)
    private readonly evidenceStorage: IReportEvidenceStoragePort,
    @Inject(REPORT_AI_TRIAGE_PORT)
    private readonly aiTriage: IReportAiTriagePort,
    @Inject(CHAT_FACADE)
    private readonly chatFacade: IChatFacade,
    @Inject(PUBLIC_PROFILE_FACADE)
    private readonly publicProfileFacade: IPublicProfileFacade,
  ) {}

  public async execute(command: CreateReportCommand): Promise<CreateReportResponseDto> {
    const now = new Date();
    const reporterId = command.reporterId.trim();
    const { dto } = command;
    const reportedUserId = dto.reportedUserId.trim();
    const evidenceBuffers = command.evidenceBuffers ?? [];

    if (!reporterId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.REPORTER_ID_REQUIRED);
    }
    if (reporterId === reportedUserId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.SELF_REPORT_FORBIDDEN);
    }
    if (evidenceBuffers.length > REPORT_POLICY.MAX_EVIDENCE_PER_REPORT) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.TOO_MANY_EVIDENCE_ITEMS);
    }

    await this.verifyTargetAndInteraction(reporterId, reportedUserId, dto);
    const trustTier = await this.resolveReporterTrustAndCheckLimit(reporterId, now);
    const distinctOpenReporters = await this.reportRepository.countDistinctOpenReporters(reportedUserId);

    const existingPending = await this.reportRepository.findPendingByReporterAndTarget(reporterId, reportedUserId);
    let savedReport: Report | null = null;
    let appendedToExisting = false;

    if (
      existingPending &&
      existingPending.claimDetails.status === ReportClaimStatus.UNCLAIMED &&
      existingPending.evidenceEntries.length + evidenceBuffers.length <= REPORT_POLICY.MAX_EVIDENCE_PER_REPORT
    ) {
      const uploadedEntries = await this.uploadEvidenceBuffers(existingPending.id, evidenceBuffers);
      try {
        const expectedVersion = existingPending.version;
        existingPending.appendEvidence(uploadedEntries, dto.reason, distinctOpenReporters, now);

        savedReport = await this.reportRepository.appendEvidenceAtomically({
          reportId: existingPending.id,
          expectedVersion,
          newEntries: uploadedEntries,
          nextSeverityRank: existingPending.severityRank,
          nextQueuePriorityScore: existingPending.queuePriorityScore,
          now,
        });

        if (savedReport) {
          appendedToExisting = true;
        } else {
          await this.cleanupUploadedEvidence(uploadedEntries);
        }
      } catch (error: unknown) {
        await this.cleanupUploadedEvidence(uploadedEntries);
        throw error;
      }
    } else if (
      existingPending &&
      existingPending.claimDetails.status === ReportClaimStatus.UNCLAIMED &&
      existingPending.evidenceEntries.length + evidenceBuffers.length > REPORT_POLICY.MAX_EVIDENCE_PER_REPORT
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.TOO_MANY_EVIDENCE_ITEMS);
    }

    if (!savedReport) {
      const reportCode = this.generateReportCode(now);
      const newReport = Report.create({
        reportCode,
        reporterId,
        reportedUserId,
        source: dto.source,
        sourceRefId: dto.sourceRefId ?? null,
        reason: dto.reason,
        description: dto.description ?? null,
        reporterTrustTier: trustTier,
        distinctOpenReporterCount: distinctOpenReporters,
        hasInteractionContext: dto.source !== ReportSource.PROFILE,
        now,
      });

      savedReport = await this.reportRepository.create(newReport);

      if (evidenceBuffers.length > 0) {
        const uploadedEntries = await this.uploadEvidenceBuffers(savedReport.id, evidenceBuffers);
        try {
          const expectedVersion = savedReport.version;
          savedReport.appendEvidence(uploadedEntries, dto.reason, distinctOpenReporters, now);
          const withEvidence = await this.reportRepository.appendEvidenceAtomically({
            reportId: savedReport.id,
            expectedVersion,
            newEntries: uploadedEntries,
            nextSeverityRank: savedReport.severityRank,
            nextQueuePriorityScore: savedReport.queuePriorityScore,
            now,
          });
          if (!withEvidence) {
            await this.cleanupUploadedEvidence(uploadedEntries);
            throw new DomainException(ErrorCode.CONFLICT, REPORT_ERROR_MESSAGES.REPORT_VERSION_CONFLICT);
          }
          savedReport = withEvidence;
        } catch (error: unknown) {
          await this.cleanupUploadedEvidence(uploadedEntries);
          throw error;
        }
      }
    }

    savedReport = await this.runSelectiveAiTriage(savedReport, distinctOpenReporters, now);

    const shouldBlockUser = Boolean(dto.blockUser);
    if (shouldBlockUser) {
      await this.publicProfileFacade.blockUser(reporterId, reportedUserId, dto.reason);
    }

    return ReportDtoMapper.toCreateResponseDto(savedReport, appendedToExisting, shouldBlockUser);
  }

  private async verifyTargetAndInteraction(
    reporterId: string,
    reportedUserId: string,
    dto: CreateReportDto,
  ): Promise<void> {
    const isInteractable = await this.publicProfileFacade.isProfileInteractable(reportedUserId);
    if (!isInteractable) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, REPORT_ERROR_MESSAGES.REPORTED_USER_NOT_FOUND);
    }

    if (dto.source === ReportSource.PROFILE) {
      return;
    }

    const sourceRefId = dto.sourceRefId?.trim() ?? '';
    if (!sourceRefId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.SOURCE_REF_ID_REQUIRED);
    }

    const hasInteraction =
      dto.source === ReportSource.CHAT
        ? await this.chatFacade.hasChatInteraction(reporterId, reportedUserId, sourceRefId)
        : await this.chatFacade.hasCallInteraction(reporterId, reportedUserId, sourceRefId);

    if (!hasInteraction) {
      throw new DomainException(ErrorCode.FORBIDDEN, REPORT_ERROR_MESSAGES.INTERACTION_REQUIRED_FOR_SOURCE);
    }
  }

  private async resolveReporterTrustAndCheckLimit(reporterId: string, now: Date): Promise<ReporterTrustTier> {
    const falseReportCount = await this.reportRepository.countFalseReportsByReporter(reporterId);
    const trustTier =
      falseReportCount >= REPORT_POLICY.LOW_TRUST_FALSE_REPORT_THRESHOLD
        ? ReporterTrustTier.LOW_TRUST_REPORTER
        : ReporterTrustTier.NORMAL;

    const dailyLimit =
      trustTier === ReporterTrustTier.LOW_TRUST_REPORTER
        ? REPORT_POLICY.DAILY_LIMIT_LOW_TRUST_REPORTER
        : REPORT_POLICY.DAILY_LIMIT_NORMAL_REPORTER;

    const windowStart = new Date(
      now.getTime() - REPORT_POLICY.RATE_LIMIT_WINDOW_SECONDS * REPORT_TIME_MS.MS_PER_SECOND,
    );
    const recentCount = await this.reportRepository.countReportsByReporterSince(reporterId, windowStart);

    if (recentCount >= dailyLimit) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, REPORT_ERROR_MESSAGES.DAILY_REPORT_LIMIT_EXCEEDED);
    }

    return trustTier;
  }

  private async uploadEvidenceBuffers(reportId: string, buffers: readonly Buffer[]): Promise<ReportEvidenceEntry[]> {
    const entries: ReportEvidenceEntry[] = [];
    for (const buffer of buffers) {
      const entry = await this.evidenceStorage.uploadEvidence({ reportId, buffer });
      entries.push(entry);
    }
    return entries;
  }

  private async cleanupUploadedEvidence(entries: readonly ReportEvidenceEntry[]): Promise<void> {
    for (const entry of entries) {
      try {
        await this.evidenceStorage.deleteEvidence(entry.s3Key);
      } catch (error: unknown) {
        this._logger.warn(`Failed to clean up orphaned evidence ${entry.s3Key}: ${getErrorMessage(error)}`);
      }
    }
  }

  private async runSelectiveAiTriage(report: Report, distinctOpenReporters: number, now: Date): Promise<Report> {
    const description = report.description?.trim() ?? '';
    if (!description) {
      return report;
    }

    const triage = await this.aiTriage.triageReportText({
      reportCode: report.reportCode,
      source: report.source,
      reason: report.reason,
      sanitizedDescription: description,
      baselineSeverityRank: report.severityRank,
    });

    if (triage.usedFallback) {
      return report;
    }

    report.applyAiTriage(triage.aiSignal, triage.recommendedSeverityRank, distinctOpenReporters, now);
    const updated = await this.reportRepository.updateAiTriageAtomically({
      reportId: report.id,
      aiSignal: report.aiSignal,
      nextSeverityRank: report.severityRank,
      nextQueuePriorityScore: report.queuePriorityScore,
      now,
    });

    return updated ?? report;
  }

  private generateReportCode(now: Date): string {
    const suffix = randomBytes(REPORT_POLICY.REPORT_CODE_RANDOM_BYTES).toString('hex').toUpperCase();
    return `${REPORT_POLICY.REPORT_CODE_PREFIX}-${now.getTime()}-${suffix}`;
  }
}
