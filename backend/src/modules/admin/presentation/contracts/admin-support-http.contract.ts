import { applyDecorators, UseGuards, UseInterceptors } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ADMIN_SUPPORT_AUDIT_CONSTANTS } from '../../domain/constants/admin-audit.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AdminSessionGuard } from '../../infrastructure/security/guards/admin-session.guard';
import { AuditLog } from '../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

interface SupportTriageAuditResponse {
  readonly topic: string | null;
  readonly priority: string;
}

interface SupportMessageAuditResponse {
  readonly visibility: string;
}

interface SupportLifecycleAuditResponse {
  readonly status: string;
}

const getRouteParam = (value: string | string[] | undefined): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

export function UseAdminSupportHttpSecurity(): ClassDecorator {
  return applyDecorators(
    UseGuards(JwtAuthGuard, AdminSessionGuard, AdminPermissionsGuard),
    UseInterceptors(AdminAuditInterceptor),
  );
}

export function AuditSupportTicketTriage(): MethodDecorator {
  return AuditLog<SupportTriageAuditResponse>({
    action: AdminAuditAction.SUPPORT_TICKET_TRIAGED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (request) => getRouteParam(request.params?.id),
    extractDetails: (_request, response: ApiResponse<SupportTriageAuditResponse>) => {
      const data = response.data;
      if (!data) {
        return undefined;
      }

      return {
        ...(data.topic ? { topic: data.topic } : {}),
        priority: data.priority,
      };
    },
  });
}

export function AuditSupportTicketReply(): MethodDecorator {
  return AuditLog<SupportMessageAuditResponse>({
    action: AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (request) => getRouteParam(request.params?.id),
    extractDetails: (_request, response: ApiResponse<SupportMessageAuditResponse>) => {
      const data = response.data;
      if (!data) {
        return undefined;
      }

      return {
        visibility: data.visibility,
        isInternal: data.visibility === ADMIN_SUPPORT_AUDIT_CONSTANTS.INTERNAL_VISIBILITY,
      };
    },
  });
}

export function AuditSupportTicketStatusUpdate(): MethodDecorator {
  return AuditLog<SupportLifecycleAuditResponse>({
    action: AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (request) => getRouteParam(request.params?.id),
    extractDetails: (_request, response: ApiResponse<SupportLifecycleAuditResponse>) => {
      const data = response.data;
      if (!data) {
        return undefined;
      }

      return {
        status: data.status,
        outcome: data.status,
      };
    },
  });
}

export function AuditSupportTicketResolution(): MethodDecorator {
  return AuditLog<SupportLifecycleAuditResponse>({
    action: AdminAuditAction.SUPPORT_TICKET_RESOLVED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (request) => getRouteParam(request.params?.id),
    extractDetails: (_request, response: ApiResponse<SupportLifecycleAuditResponse>) => {
      const data = response.data;
      if (!data) {
        return undefined;
      }

      return {
        status: data.status,
        outcome: ADMIN_SUPPORT_AUDIT_CONSTANTS.OUTCOME_RESOLVED,
      };
    },
  });
}

export function AuditSupportTicketRelease(): MethodDecorator {
  return AuditLog<SupportLifecycleAuditResponse>({
    action: AdminAuditAction.SUPPORT_TICKET_RELEASED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    extractResourceId: (request) => getRouteParam(request.params?.id),
    extractDetails: (_request, response: ApiResponse<SupportLifecycleAuditResponse>) => {
      const data = response.data;
      if (!data) {
        return undefined;
      }

      return {
        status: data.status,
        outcome: ADMIN_SUPPORT_AUDIT_CONSTANTS.OUTCOME_RELEASED,
      };
    },
  });
}

export function AuditSupportAssignmentAuditReplay(): MethodDecorator {
  return AuditLog({
    action: AdminAuditAction.SUPPORT_TICKET_AUDIT_REPLAYED,
    resourceType: AdminAuditResourceType.SUPPORT_TICKET_ACTIVITY,
    extractResourceId: (request) => getRouteParam(request.params?.activityId),
  });
}
