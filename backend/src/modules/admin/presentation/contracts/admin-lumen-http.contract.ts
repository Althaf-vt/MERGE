import { UseInterceptors } from '@nestjs/common';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AuditLog } from '../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

interface LumenTriggerAuditResponse {
  readonly triggered: boolean;
  readonly reason: string;
  readonly recommendationId: string | null;
}

const getRouteParam = (value: string | string[] | undefined): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

export function UseAdminLumenAudit(): ClassDecorator {
  return UseInterceptors(AdminAuditInterceptor);
}

export function AuditLumenManualTrigger(): MethodDecorator {
  return AuditLog<LumenTriggerAuditResponse>({
    action: AdminAuditAction.LUMEN_MANUAL_TRIGGERED,
    resourceType: AdminAuditResourceType.LUMEN,
    extractResourceId: (request: AuthenticatedRequest) => getRouteParam(request.params?.userId),
    extractDetails: (_request, response: ApiResponse<LumenTriggerAuditResponse>) => {
      const data = response.data;
      if (!data) {
        return undefined;
      }

      return {
        triggered: data.triggered,
        reasonCode: data.reason,
        recommendationId: data.recommendationId ?? null,
      };
    },
  });
}
