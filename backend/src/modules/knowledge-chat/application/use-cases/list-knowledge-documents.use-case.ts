import { Inject, Injectable } from '@nestjs/common';
import { KnowledgeDocumentItemDto } from '../dtos/admin-knowledge-document.dto';
import { IKnowledgeStoragePort, KNOWLEDGE_STORAGE_PORT } from '../interfaces/knowledge-storage.interface';
import { IListKnowledgeDocumentsUseCase } from '../interfaces/list-knowledge-documents.use-case.interface';
import { KnowledgeDocumentMapper } from '../mappers/knowledge-document.mapper';

@Injectable()
export class ListKnowledgeDocumentsUseCase implements IListKnowledgeDocumentsUseCase {
  constructor(@Inject(KNOWLEDGE_STORAGE_PORT) private readonly _storage: IKnowledgeStoragePort) {}

  async execute(): Promise<readonly KnowledgeDocumentItemDto[]> {
    const { documents } = await this._storage.readCatalog();
    const activeDocuments = documents.filter((doc) => doc.toSnapshot().status !== 'withdrawn');
    return KnowledgeDocumentMapper.toDtoList(activeDocuments);
  }
}
