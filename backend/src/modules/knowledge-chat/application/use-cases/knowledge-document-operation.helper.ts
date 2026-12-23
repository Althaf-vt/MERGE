import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  KNOWLEDGE_ADMIN_ACCESS_GROUPS,
  KNOWLEDGE_MEMBER_ACCESS_GROUP,
} from '../../domain/constants/knowledge-access-groups.constant';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import {
  KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS,
  KNOWLEDGE_MIME_TO_EXTENSION,
  KNOWLEDGE_UPLOAD_LIMITS,
  KNOWLEDGE_UPLOAD_MIME_TYPES,
} from '../../domain/constants/knowledge-document-management.constant';
import { IKnowledgeDocumentProcessorPort } from '../interfaces/knowledge-document-processor.interface';
import { IKnowledgeStoragePort } from '../interfaces/knowledge-storage.interface';

export function validateKnowledgeAccessGroup(audience: KnowledgeAudience, requiredAccessGroup: string): void {
  if (audience === 'member') {
    if (requiredAccessGroup !== KNOWLEDGE_MEMBER_ACCESS_GROUP) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.INVALID_ACCESS_GROUP);
    }
    return;
  }

  const validAdminGroup = KNOWLEDGE_ADMIN_ACCESS_GROUPS.some((rule) => rule.groupId === requiredAccessGroup);
  if (!validAdminGroup) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.INVALID_ACCESS_GROUP);
  }
}

export async function validateKnowledgeUploadBuffer(
  processor: IKnowledgeDocumentProcessorPort,
  title: string,
  mimeType: string,
  buffer: Buffer,
): Promise<void> {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.EMPTY_FILE);
  }
  if (buffer.length > KNOWLEDGE_UPLOAD_LIMITS.MAX_FILE_BYTES) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.FILE_TOO_LARGE);
  }
  if (!KNOWLEDGE_UPLOAD_MIME_TYPES.includes(mimeType)) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.UNSUPPORTED_MIME_TYPE);
  }
  await processor.splitDocument({ documentId: title, title, mimeType, buffer });
}

export function buildKnowledgeSourceKey(
  audience: KnowledgeAudience,
  documentId: string,
  revision: number,
  mimeType: string,
  buildSuffix?: string,
): string {
  const ext = KNOWLEDGE_MIME_TO_EXTENSION[mimeType] ?? KNOWLEDGE_UPLOAD_LIMITS.DEFAULT_EXTENSION;
  const fileName = buildSuffix ? `source-${buildSuffix}.${ext}` : `source.${ext}`;
  return `${audience}/${documentId}/${revision}/${fileName}`;
}

export function inferMimeFromSourceKey(sourceKey: string): string {
  const ext = sourceKey.split('.').pop()?.toLowerCase() ?? KNOWLEDGE_UPLOAD_LIMITS.DEFAULT_EXTENSION;
  const match = Object.entries(KNOWLEDGE_MIME_TO_EXTENSION).find(([, value]) => value === ext);
  return match ? match[0] : KNOWLEDGE_UPLOAD_LIMITS.DEFAULT_MIME_TYPE;
}

export function requireCatalogDocument(documents: readonly KnowledgeDocument[], documentId: string): KnowledgeDocument {
  const found = documents.find((doc) => doc.documentId === documentId);
  if (!found) {
    throw new DomainException(
      ErrorCode.KNOWLEDGE_DOCUMENT_NOT_FOUND,
      KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.DOCUMENT_NOT_FOUND,
    );
  }
  return found;
}

export async function replaceCatalogDocument(
  storage: IKnowledgeStoragePort,
  version: number,
  documents: readonly KnowledgeDocument[],
  etag: string | null,
  updatedDocument: KnowledgeDocument,
): Promise<void> {
  const nextDocuments = documents.map((doc) => (doc.documentId === updatedDocument.documentId ? updatedDocument : doc));
  await storage.writeCatalog(version + 1, nextDocuments, etag);
}
