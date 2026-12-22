import { KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';

export const REPLACE_KNOWLEDGE_DOCUMENT_USE_CASE = 'REPLACE_KNOWLEDGE_DOCUMENT_USE_CASE';

export interface ReplaceKnowledgeDocumentCommand {
  readonly adminId: string;
  readonly documentId: string;
  readonly operationKey?: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

export interface IReplaceKnowledgeDocumentUseCase {
  execute(command: ReplaceKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto>;
}
