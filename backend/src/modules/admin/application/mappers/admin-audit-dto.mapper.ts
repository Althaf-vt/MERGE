import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { ReportSanctionEnforcementFailedEvent } from '../../../../shared/domain/events/report-sanction-audit-events.contract';
import { SupportAssignmentCommittedEvent } from '../../../../shared/domain/events/support-assignment-events.contract';
import { SupportTicketIntakeCommittedEvent } from '../../../../shared/domain/events/support-ticket-intake-audit-events.contract';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_AUDIT_ERROR_MESSAGES, ADMIN_AUDIT_SYSTEM_ACTOR } from '../../domain/constants/admin-audit.constants';
import { AdminAuditLog } from '../../domain/entities/admin-audit-log.entity';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { PaginatedAdminAuditLogsResult } from '../../domain/interfaces/admin-audit-log-repository.interface';
import { CreateAdminAuditLogProps } from '../../domain/interfaces/admin-audit-log.types';
import {
  AdminAuditLogResponseDto,
  PaginatedAdminAuditLogsResponseDto,
  RecordAdminAuditLogDto,
} from '../dtos/admin-audit-log.dto';
import { AdminAuditDetailsMapper } from './admin-audit-details.mapper';
import { AdminActorSummary } from './admin-dto.mapper';
import { AdminUserActivityAuditDto } from '../interfaces/admin-user-activity-facade.interface';

export class AdminAuditDtoMapper {
  public static toCreateProps(dto: RecordAdminAuditLogDto): CreateAdminAuditLogProps {
    return {
      supportActivityId: dto.supportActivityId,
      createdAt: dto.createdAt,
      adminId: dto.adminId,
      adminEmail: dto.adminEmail,
      adminName: dto.adminName,
      action: dto.action,
      resourceType: dto.resourceType,
      resourceId: dto.resourceId,
      details: dto.details,
      ipAddress: dto.ipAddress,
      userAgent: dto.userAgent,
    };
  }

  public static fromSupportAssignment(event: SupportAssignmentCommittedEvent): RecordAdminAuditLogDto {
    const { activityId, ticketId, actorId, assigneeId, previousAssigneeId, capacityOverridden } = event;
    const action = capacityOverridden
      ? AdminAuditAction.SUPPORT_CAPACITY_OVERRIDDEN
      : previousAssigneeId
        ? AdminAuditAction.SUPPORT_TICKET_REASSIGNED
        : AdminAuditAction.SUPPORT_TICKET_ASSIGNED;
    return {
      supportActivityId: activityId,
      adminId: actorId,
      action,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: ticketId,
      details: { assigneeId, previousAssigneeId, capacityOverridden },
      createdAt: event.occuredOn,
    };
  }

  public static fromReportSanctionFailure(event: ReportSanctionEnforcementFailedEvent): RecordAdminAuditLogDto {
    const bulkClosedReportIds = [...event.bulkClosedReportIds];
    return {
      adminId: event.adminId,
      action: AdminAuditAction.REPORT_SANCTION_FAILED,
      resourceType: AdminAuditResourceType.REPORT,
      resourceId: event.reportId,
      details: {
        sanction: event.sanction,
        enforcementOutcome: event.enforcementOutcome,
        bulkClosedReportIds,
        bulkClosedCount: bulkClosedReportIds.length,
      },
      createdAt: event.occuredOn,
    };
  }

  public static fromSupportTicketIntake(event: SupportTicketIntakeCommittedEvent): RecordAdminAuditLogDto {
    const activityId = event.activityId?.trim();
    const ticketId = event.ticketId?.trim();
    const submissionChannel = event.submissionChannel?.trim();
    const hasValidTimestamp = event.occuredOn instanceof Date && !Number.isNaN(event.occuredOn.getTime());

    if (!activityId || !ticketId || !submissionChannel || !hasValidTimestamp) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        ADMIN_AUDIT_ERROR_MESSAGES.INCOMPLETE_SUPPORT_INTAKE_EVENT,
      );
    }

    return {
      supportActivityId: activityId,
      adminId: ADMIN_AUDIT_SYSTEM_ACTOR.ADMIN_ID,
      adminName: ADMIN_AUDIT_SYSTEM_ACTOR.ADMIN_NAME,
      action: AdminAuditAction.SUPPORT_TICKET_CREATED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: ticketId,
      details: { channel: submissionChannel },
      createdAt: event.occuredOn,
    };
  }

  public static toResponseDto(entity: AdminAuditLog): AdminAuditLogResponseDto {
    return {
      id: entity.id ?? '',
      adminId: entity.adminId,
      adminEmail: entity.adminEmail ?? null,
      adminName: entity.adminName ?? null,
      action: entity.action,
      resourceType: entity.resourceType,
      resourceId: entity.resourceId,
      details: AdminAuditDetailsMapper.sanitize(entity.action, entity.details),
      ipAddress: entity.ipAddress ?? null,
      userAgent: entity.userAgent ?? null,
      createdAt: entity.createdAt,
    };
  }

  public static toResponseDtoList(entities: AdminAuditLog[]): AdminAuditLogResponseDto[] {
    return entities.map((entity) => AdminAuditDtoMapper.toResponseDto(entity));
  }

  public static toPaginatedResponseDto(result: PaginatedAdminAuditLogsResult): PaginatedAdminAuditLogsResponseDto {
    return {
      data: AdminAuditDtoMapper.toResponseDtoList(result.data),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  public static enrichPaginatedResponseDto(
    response: PaginatedAdminAuditLogsResponseDto,
    actorById: ReadonlyMap<string, AdminActorSummary>,
  ): PaginatedAdminAuditLogsResponseDto {
    return {
      ...response,
      data: response.data.map((row) => {
        const actor = actorById.get(row.adminId);
        if (!actor) {
          return row;
        }
        return {
          ...row,
          adminName: row.adminName ?? actor.fullName,
          adminEmail: row.adminEmail ?? actor.email,
        };
      }),
    };
  }

  public static toUserActivityDto(log: AdminAuditLog): AdminUserActivityAuditDto {
    return {
      id: log.id ?? '',
      adminId: log.adminId,
      adminName: log.adminName ?? null,
      action: log.action,
      details: log.details ?? null,
      createdAt: log.createdAt,
    };
  }

  public static toUserActivityDtoList(logs: AdminAuditLog[]): AdminUserActivityAuditDto[] {
    return logs.map((log) => AdminAuditDtoMapper.toUserActivityDto(log));
  }
}
