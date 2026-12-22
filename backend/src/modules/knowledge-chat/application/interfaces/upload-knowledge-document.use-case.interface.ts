import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';

export const UPLOAD_KNOWLEDGE_DOCUMENT_USE_CASE = 'UPLOAD_KNOWLEDGE_DOCUMENT_USE_CASE';

export interface UploadKnowledgeDocumentCommand {
  readonly adminId: string;
  readonly title: string;
  readonly audience: KnowledgeAudience;
  readonly requiredAccessGroup: string;
  readonly effectiveFrom: string | null;
  readonly effectiveUntil: string | null;
  readonly operationKey?: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

export interface IUploadKnowledgeDocumentUseCase {
  execute(command: UploadKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto>;
}
