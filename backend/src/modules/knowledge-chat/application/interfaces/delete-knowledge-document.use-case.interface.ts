import { KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';

export const DELETE_KNOWLEDGE_DOCUMENT_USE_CASE = 'DELETE_KNOWLEDGE_DOCUMENT_USE_CASE';

export interface DeleteKnowledgeDocumentCommand {
  readonly adminId: string;
  readonly documentId: string;
  readonly confirmTitle: string;
  readonly operationKey?: string;
}

export interface IDeleteKnowledgeDocumentUseCase {
  execute(command: DeleteKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto>;
}
