import { applyDecorators, UseGuards, UseInterceptors } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AdminSessionGuard } from '../../infrastructure/security/guards/admin-session.guard';
import { AuditLog } from '../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

const getRouteParam = (value: string | string[] | undefined): string | undefined =>
  typeof value === 'string' ? value : undefined;

const auditSupportTicket = (action: AdminAuditAction) =>
  AuditLog({
    action,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (request) => getRouteParam(request.params.id),
  });

export function UseAdminSupportHttpSecurity(): ClassDecorator {
  return applyDecorators(
    UseGuards(JwtAuthGuard, AdminSessionGuard, AdminPermissionsGuard),
    UseInterceptors(AdminAuditInterceptor),
  );
}

export function AuditSupportTicketTriage(): MethodDecorator {
  return auditSupportTicket(AdminAuditAction.SUPPORT_TICKET_TRIAGED);
}

export function AuditSupportTicketReply(): MethodDecorator {
  return auditSupportTicket(AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED);
}

export function AuditSupportTicketStatusUpdate(): MethodDecorator {
  return auditSupportTicket(AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED);
}

export function AuditSupportTicketResolution(): MethodDecorator {
  return auditSupportTicket(AdminAuditAction.SUPPORT_TICKET_RESOLVED);
}

export function AuditSupportTicketRelease(): MethodDecorator {
  return auditSupportTicket(AdminAuditAction.SUPPORT_TICKET_RELEASED);
}

export function AuditSupportAssignmentAuditReplay(): MethodDecorator {
  return AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_AUDIT_REPLAYED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET_ACTIVITY,
    extractResourceId: (request) => getRouteParam(request.params.activityId),
  });
}
