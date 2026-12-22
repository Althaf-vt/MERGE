import { KnowledgeDocumentItemDto } from '../dtos/admin-knowledge-document.dto';

export const LIST_KNOWLEDGE_DOCUMENTS_USE_CASE = 'LIST_KNOWLEDGE_DOCUMENTS_USE_CASE';

export interface IListKnowledgeDocumentsUseCase {
  execute(): Promise<readonly KnowledgeDocumentItemDto[]>;
}
