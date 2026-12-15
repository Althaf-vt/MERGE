import { UseInterceptors } from '@nestjs/common';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../admin/domain/enums/admin-audit.enums';
import { AuditLog } from '../../../admin/presentation/decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../../admin/presentation/interceptors/admin-audit.interceptor';
import { ResolveReportResponseDto } from '../../application/dtos/admin-report.dto';
import { ReportSummaryResponseDto } from '../../application/dtos/report-response.dto';
import { ReportStatus } from '../../domain/enums/report.enums';

const getRouteParam = (value: string | string[] | undefined): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const extractReportId = (
  request: AuthenticatedRequest,
  response: ApiResponse<ReportSummaryResponseDto>,
): string | undefined => {
  const responseId = response.data?.id?.trim();
  if (responseId) {
    return responseId;
  }
  return getRouteParam(request.params?.id);
};

const auditReportLifecycle = (action: AdminAuditAction): MethodDecorator =>
  AuditLog<ReportSummaryResponseDto>({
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
  return AuditLog<ResolveReportResponseDto>({
    action: (_request, response: ApiResponse<ResolveReportResponseDto>) =>
      response.data?.appliedSanction || response.data?.report?.status === ReportStatus.ACTIONED
        ? AdminAuditAction.REPORT_SANCTIONED
        : AdminAuditAction.REPORT_DISMISSED,
    resourceType: AdminAuditResourceType.REPORT,
    extractResourceId: (request: AuthenticatedRequest, response: ApiResponse<ResolveReportResponseDto>) => {
      const responseId = response.data?.report?.id?.trim();
      if (responseId) {
        return responseId;
      }
      return getRouteParam(request.params?.id);
    },
    extractDetails: (_request, response: ApiResponse<ResolveReportResponseDto>) => {
      const data = response.data;
      if (!data?.report) {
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
