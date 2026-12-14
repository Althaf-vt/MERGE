import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { ReportChatCallContextDto } from '../../../chat/application/dtos/chat-report-context.dto';
import { CHAT_FACADE, IChatFacade } from '../../../chat/application/interfaces/chat-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { REPORT_ERROR_MESSAGES } from '../../domain/constants/report-error-messages.constant';
import { Report } from '../../domain/entities/report.entity';
import { ReportSource } from '../../domain/enums/report.enums';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { AdminReportDetailResponseDto, AdminReportEvidencePresignedDto } from '../dtos/admin-report.dto';
import { IReportEvidenceStoragePort, REPORT_EVIDENCE_STORAGE_PORT } from '../interfaces/report-evidence-storage.port';
import { IGetAdminReportDetailUseCase } from '../interfaces/report-use-cases.interface';
import { ReportDtoMapper } from '../mappers/report-dto.mapper';

@Injectable()
export class GetAdminReportDetailUseCase implements IGetAdminReportDetailUseCase {
  private readonly _logger = new Logger(GetAdminReportDetailUseCase.name);

  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: IReportRepository,
    @Inject(REPORT_EVIDENCE_STORAGE_PORT)
    private readonly evidenceStorage: IReportEvidenceStoragePort,
    @Inject(CHAT_FACADE)
    private readonly chatFacade: IChatFacade,
    @Inject(PUBLIC_PROFILE_FACADE)
    private readonly publicProfileFacade: IPublicProfileFacade,
  ) {}

  public async execute(reportId: string): Promise<AdminReportDetailResponseDto> {
    const now = new Date();
    const report = await this.reportRepository.findById(reportId.trim());
    if (!report) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, REPORT_ERROR_MESSAGES.REPORT_NOT_FOUND);
    }

    const [openCounts, otherOpenReports, pastReportHistory, profilesMap, platformContext, presignedEvidence] =
      await Promise.all([
        this.reportRepository.countOpenReportsByTargetIds([report.reportedUserId]),
        this.reportRepository.findOtherOpenReports(report.reportedUserId, report.id),
        this.reportRepository.findPastReportHistory(report.reportedUserId, report.id),
        this.publicProfileFacade.getPublicProfiles([report.reportedUserId, report.reporterId]),
        this.fetchPlatformContext(report),
        this.resolvePresignedEvidence(report),
      ]);

    return ReportDtoMapper.toAdminDetailResponseDto({
      report,
      openReportCount: openCounts[report.reportedUserId] ?? 0,
      now,
      platformContext,
      reportedUserProfile: profilesMap.get(report.reportedUserId) ?? null,
      reporterProfile: profilesMap.get(report.reporterId) ?? null,
      presignedEvidence,
      otherOpenReports,
      pastReportHistory,
    });
  }

  private async fetchPlatformContext(report: Report): Promise<ReportChatCallContextDto | null> {
    if (!report.sourceRefId) {
      return null;
    }

    if (report.source === ReportSource.CHAT) {
      return this.chatFacade.getReportContext(report.sourceRefId, undefined);
    }

    if (report.source === ReportSource.AUDIO_CALL || report.source === ReportSource.VIDEO_CALL) {
      return this.chatFacade.getReportContext(undefined, report.sourceRefId);
    }

    return null;
  }

  private async resolvePresignedEvidence(report: Report): Promise<AdminReportEvidencePresignedDto[]> {
    const entries = report.evidenceEntries;
    const results: AdminReportEvidencePresignedDto[] = [];

    for (const entry of entries) {
      let downloadUrl: string | null = null;
      try {
        downloadUrl = await this.evidenceStorage.getAdminDownloadUrl(entry);
      } catch (error: unknown) {
        this._logger.warn(`Unable to presign evidence ${entry.s3Key}: ${getErrorMessage(error)}`);
      }
      results.push(ReportDtoMapper.toEvidencePresignedDto(entry, downloadUrl));
    }

    return results;
  }
}
