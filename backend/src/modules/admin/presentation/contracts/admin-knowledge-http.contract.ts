import { UseInterceptors } from '@nestjs/common';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AuditLog } from '../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

interface KnowledgeDocumentAuditResponse {
  readonly documentId?: string;
}

const getRouteParam = (value: string | string[] | undefined): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const extractDocumentId = (
  request: AuthenticatedRequest,
  response: ApiResponse<KnowledgeDocumentAuditResponse>,
): string | undefined => {
  const responseId = response.data?.documentId?.trim();
  if (responseId) {
    return responseId;
  }
  return getRouteParam(request.params?.id);
};

export function UseAdminKnowledgeAudit(): ClassDecorator {
  return UseInterceptors(AdminAuditInterceptor);
}

export function AuditKnowledgeDocumentUpload(): MethodDecorator {
  return AuditLog<KnowledgeDocumentAuditResponse>({
    action: AdminAuditAction.KNOWLEDGE_DOCUMENT_UPLOADED,
    resourceType: AdminAuditResourceType.KNOWLEDGE_DOCUMENT,
    extractResourceId: extractDocumentId,
  });
}

export function AuditKnowledgeDocumentReplace(): MethodDecorator {
  return AuditLog<KnowledgeDocumentAuditResponse>({
    action: AdminAuditAction.KNOWLEDGE_DOCUMENT_REPLACED,
    resourceType: AdminAuditResourceType.KNOWLEDGE_DOCUMENT,
    extractResourceId: extractDocumentId,
  });
}

export function AuditKnowledgeDocumentDelete(): MethodDecorator {
  return AuditLog<KnowledgeDocumentAuditResponse>({
    action: AdminAuditAction.KNOWLEDGE_DOCUMENT_DELETED,
    resourceType: AdminAuditResourceType.KNOWLEDGE_DOCUMENT,
    extractResourceId: extractDocumentId,
  });
}

export function AuditKnowledgeDocumentReEmbed(): MethodDecorator {
  return AuditLog<KnowledgeDocumentAuditResponse>({
    action: AdminAuditAction.KNOWLEDGE_DOCUMENT_REEMBEDDED,
    resourceType: AdminAuditResourceType.KNOWLEDGE_DOCUMENT,
    extractResourceId: extractDocumentId,
  });
}
