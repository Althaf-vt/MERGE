import { SupportAssignmentCommittedEvent } from '../../../../shared/domain/events/support-assignment-events.contract';
import { AdminAuditLog } from '../../domain/entities/admin-audit-log.entity';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { PaginatedAdminAuditLogsResult } from '../../domain/interfaces/admin-audit-log-repository.interface';
import {
  AdminAuditLogResponseDto,
  PaginatedAdminAuditLogsResponseDto,
  RecordAdminAuditLogDto,
} from '../dtos/admin-audit-log.dto';

export class AdminAuditDtoMapper {
  public static fromSupportAssignment(event: SupportAssignmentCommittedEvent): RecordAdminAuditLogDto {
    const { activityId, ticketId, actorId, assigneeId, previousAssigneeId, reason, capacityOverridden } = event;
    return {
      supportActivityId: activityId,
      adminId: actorId,
      action: previousAssigneeId
        ? AdminAuditAction.SUPPORT_TICKET_REASSIGNED
        : AdminAuditAction.SUPPORT_TICKET_ASSIGNED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: ticketId,
      details: { assigneeId, previousAssigneeId, reason, capacityOverridden },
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
      details: entity.details ?? null,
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
}
