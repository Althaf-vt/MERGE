import { UseInterceptors } from '@nestjs/common';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../admin/domain/enums/admin-audit.enums';
import { AuditLog } from '../../../admin/presentation/decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../../admin/presentation/interceptors/admin-audit.interceptor';
import { ReportSummaryResponseDto } from '../../application/dtos/report-response.dto';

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
