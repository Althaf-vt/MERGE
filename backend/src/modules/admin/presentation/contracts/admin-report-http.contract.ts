import { UseInterceptors } from '@nestjs/common';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AuditLog } from '../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

interface ReportSummaryAuditResponse {
  readonly id?: string;
}

interface ResolveReportAuditResponse {
  readonly report?: {
    readonly id?: string;
    readonly status?: string;
  };
  readonly bulkClosedReportIds?: readonly string[];
  readonly appliedSanction?: string | null;
}

const REPORT_ACTIONED_STATUS = 'ACTIONED';

const getRouteParam = (value: string | string[] | undefined): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const extractReportId = (
  request: AuthenticatedRequest,
  response: ApiResponse<ReportSummaryAuditResponse>,
): string | undefined => {
  const responseId = response.data?.id?.trim();
  if (responseId) {
    return responseId;
  }
  return getRouteParam(request.params?.id);
};

const auditReportLifecycle = (action: AdminAuditAction): MethodDecorator =>
  AuditLog<ReportSummaryAuditResponse>({
    action,
    resourceType: AdminAuditResourceType.REPORT,
    extractResourceId: extractReportId,
  });

export function UseAdminReportAudit(): ClassDecorator {
  return UseInterceptors(AdminAuditInterceptor);
}

export function AuditReportClaim(): MethodDecorator {
  return auditReportLifecycle(AdminAuditAction.REPORT_CLAIMED);
}

export function AuditReportRelease(): MethodDecorator {
  return auditReportLifecycle(AdminAuditAction.REPORT_RELEASED);
}

export function AuditReportTakeover(): MethodDecorator {
  return auditReportLifecycle(AdminAuditAction.REPORT_TAKEN_OVER);
}

export function AuditReportResolution(): MethodDecorator {
  return AuditLog<ResolveReportAuditResponse>({
    action: (_request, response: ApiResponse<ResolveReportAuditResponse>) =>
      response.data?.appliedSanction || response.data?.report?.status === REPORT_ACTIONED_STATUS
        ? AdminAuditAction.REPORT_SANCTIONED
        : AdminAuditAction.REPORT_DISMISSED,
    resourceType: AdminAuditResourceType.REPORT,
    extractResourceId: (request: AuthenticatedRequest, response: ApiResponse<ResolveReportAuditResponse>) => {
      const responseId = response.data?.report?.id?.trim();
      if (responseId) {
        return responseId;
      }
      return getRouteParam(request.params?.id);
    },
    extractDetails: (_request, response: ApiResponse<ResolveReportAuditResponse>) => {
      const data = response.data;
      if (!data?.report?.status) {
        return undefined;
      }

      const bulkClosedReportIds: string[] = (data.bulkClosedReportIds ?? []).filter(
        (id): id is string => typeof id === 'string',
      );
      const details: {
        decision: string;
        sanction?: string;
        bulkClosedReportIds: string[];
        bulkClosedCount: number;
      } = {
        decision: data.report.status,
        bulkClosedReportIds,
        bulkClosedCount: bulkClosedReportIds.length,
      };

      if (data.appliedSanction) {
        details.sanction = data.appliedSanction;
      }

      return details;
    },
  });
}
