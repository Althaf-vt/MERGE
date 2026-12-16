import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import {
  REPORT_SANCTION_ENFORCEMENT_FAILED,
  REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED,
  ReportSanctionEnforcementFailedEvent,
} from '../../../../shared/domain/events/report-sanction-audit-events.contract';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import {
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../../../users/application/interfaces/user-management-facade.interface';
import { REPORT_ERROR_MESSAGES } from '../../domain/constants/report-error-messages.constant';
import { REPORT_POLICY } from '../../domain/constants/report.constants';
import { ReportResolutionDecision, ReportSanctionAction } from '../../domain/enums/report.enums';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { ResolveReportResponseDto } from '../dtos/admin-report.dto';
import { IResolveReportUseCase, ResolveReportCommand } from '../interfaces/report-use-cases.interface';
import { ReportDtoMapper } from '../mappers/report-dto.mapper';

@Injectable()
export class ResolveReportUseCase implements IResolveReportUseCase {
  private readonly logger = new Logger(ResolveReportUseCase.name);

  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: IReportRepository,
    @Inject(USER_MANAGEMENT_FACADE)
    private readonly userManagementFacade: IUserManagementFacade,
    @Inject(DOMAIN_EVENT_PUBLISHER)
    private readonly domainEventPublisher: IDomainEventPublisher,
  ) {}

  public async execute(command: ResolveReportCommand): Promise<ResolveReportResponseDto> {
    const now = new Date();
    const adminId = command.adminId.trim();
    const { dto } = command;

    const report = await this.reportRepository.findById(command.reportId.trim());
    if (!report) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, REPORT_ERROR_MESSAGES.REPORT_NOT_FOUND);
    }

    const expectedVersion = report.version;
    let appliedSanction: ReportSanctionAction | null = null;
    let relatedReportIdsToClose: readonly string[] = [];

    if (dto.decision === ReportResolutionDecision.DISMISS_NO_VIOLATION) {
      report.dismissAsNoViolation(adminId, dto.moderationNote ?? null, now);
    } else if (dto.decision === ReportResolutionDecision.DISMISS_FALSE_OR_ABUSIVE) {
      report.dismissAsFalseOrAbusive(adminId, dto.moderationNote ?? '', now);
    } else {
      if (!dto.actionTaken) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.INVALID_RESOLUTION_TRANSITION);
      }
      appliedSanction = dto.actionTaken;
      const moderationNote = dto.moderationNote?.trim() ?? '';
      report.resolveWithSanction(adminId, appliedSanction, moderationNote, now);
      relatedReportIdsToClose = dto.relatedReportIdsToClose ?? [];
    }

    const persistenceResult = await this.reportRepository.saveResolutionWithBulkClose({
      report: report.toJSON(),
      expectedVersion,
      relatedReportIdsToClose,
      resolvedByAdminId: adminId,
      actionTaken: appliedSanction,
      moderationNote: report.resolution?.moderationNote ?? null,
      now,
    });

    if (appliedSanction) {
      try {
        await this.applyUserSanction(
          report.reportedUserId,
          appliedSanction,
          report.resolution?.moderationNote ?? '',
          dto,
        );
      } catch (error: unknown) {
        const committedReportId = report.id ?? command.reportId.trim();
        const failureEvent: ReportSanctionEnforcementFailedEvent = {
          eventName: REPORT_SANCTION_ENFORCEMENT_FAILED,
          occuredOn: new Date(),
          reportId: committedReportId,
          adminId,
          sanction: appliedSanction,
          enforcementOutcome: REPORT_SANCTION_ENFORCEMENT_OUTCOME_FAILED,
          bulkClosedReportIds: persistenceResult.bulkClosedReportIds,
        };
        try {
          await this.domainEventPublisher.publish(failureEvent);
        } catch (publishError: unknown) {
          const { message, stack } = normalizeError(publishError);
          this.logger.error(
            `Failed to publish ${REPORT_SANCTION_ENFORCEMENT_FAILED} for report ${committedReportId}: ${message}`,
            stack,
          );
        }
        throw error;
      }
    }

    return ReportDtoMapper.toResolveResponseDto(report, persistenceResult.bulkClosedReportIds, appliedSanction);
  }

  private async applyUserSanction(
    reportedUserId: string,
    actionTaken: ReportSanctionAction,
    moderationNote: string,
    dto: ResolveReportCommand['dto'],
  ): Promise<void> {
    if (actionTaken === ReportSanctionAction.SUSPEND) {
      await this.userManagementFacade.suspendUser(
        reportedUserId,
        dto.suspensionDuration ?? REPORT_POLICY.DEFAULT_SUSPENSION_DURATION_DAYS,
        dto.suspensionUnit ?? REPORT_POLICY.DEFAULT_SUSPENSION_UNIT,
        moderationNote,
      );
      return;
    }

    if (actionTaken === ReportSanctionAction.BAN) {
      await this.userManagementFacade.banUser(reportedUserId, moderationNote);
    }
  }
}
