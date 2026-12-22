import { KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';

export const RE_EMBED_KNOWLEDGE_DOCUMENT_USE_CASE = 'RE_EMBED_KNOWLEDGE_DOCUMENT_USE_CASE';

export interface ReEmbedKnowledgeDocumentCommand {
  readonly adminId: string;
  readonly documentId: string;
  readonly operationKey?: string;
}

export interface IReEmbedKnowledgeDocumentUseCase {
  execute(command: ReEmbedKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto>;
}
