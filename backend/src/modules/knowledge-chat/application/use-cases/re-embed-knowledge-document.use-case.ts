import { Inject, Injectable } from '@nestjs/common';
import { KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';
import { IKnowledgeIdGeneratorPort, KNOWLEDGE_ID_GENERATOR_PORT } from '../interfaces/knowledge-id-generator.interface';
import {
  IKnowledgeIngestionQueuePort,
  KNOWLEDGE_INGESTION_QUEUE_PORT,
} from '../interfaces/knowledge-ingestion-queue.interface';
import { IKnowledgeStoragePort, KNOWLEDGE_STORAGE_PORT } from '../interfaces/knowledge-storage.interface';
import {
  IReEmbedKnowledgeDocumentUseCase,
  ReEmbedKnowledgeDocumentCommand,
} from '../interfaces/re-embed-knowledge-document.use-case.interface';
import { KnowledgeDocumentMapper } from '../mappers/knowledge-document.mapper';
import {
  buildKnowledgeSourceKey,
  inferMimeFromSourceKey,
  replaceCatalogDocument,
  requireCatalogDocument,
} from './knowledge-document-operation.helper';

@Injectable()
export class ReEmbedKnowledgeDocumentUseCase implements IReEmbedKnowledgeDocumentUseCase {
  constructor(
    @Inject(KNOWLEDGE_STORAGE_PORT) private readonly _storage: IKnowledgeStoragePort,
    @Inject(KNOWLEDGE_INGESTION_QUEUE_PORT) private readonly _queue: IKnowledgeIngestionQueuePort,
    @Inject(KNOWLEDGE_ID_GENERATOR_PORT) private readonly _idGenerator: IKnowledgeIdGeneratorPort,
  ) {}

  async execute(command: ReEmbedKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto> {
    const { version, documents, etag } = await this._storage.readCatalog();
    const existingDoc = requireCatalogDocument(documents, command.documentId);
    const existing = existingDoc.toSnapshot();

    const operationId = command.operationKey?.trim() || this._idGenerator.generateId();
    if (existing.pendingOperation?.operationId === operationId) {
      return KnowledgeDocumentMapper.toOperationAcceptedDto(
        existing.documentId,
        existing.pendingOperation.operationId,
        existing.status,
      );
    }

    const targetBuildId = this._idGenerator.generateId();
    const mimeType = inferMimeFromSourceKey(existing.privateSourceKey);
    const freshKey = buildKnowledgeSourceKey(
      existing.audience,
      existing.documentId,
      existing.contentRevision,
      mimeType,
      targetBuildId,
    );

    const updated = existingDoc.requestReEmbed({
      privateSourceKey: freshKey,
      operationId,
      targetBuildId,
      adminId: command.adminId,
      nowIso: new Date().toISOString(),
    });

    await this._storage.copySourceDocument(existing.privateSourceKey, freshKey);
    await replaceCatalogDocument(this._storage, version, documents, etag, updated);

    await this._queue.enqueueProcessDocument({
      operationId,
      documentId: existing.documentId,
      audience: existing.audience,
      mimeType,
      targetBuildId,
      supersededBuildId: existing.activeBuildId,
      supersededSourceKey: existing.privateSourceKey,
    });

    return KnowledgeDocumentMapper.toOperationAcceptedDto(
      existing.documentId,
      operationId,
      updated.toSnapshot().status,
    );
  }
}
