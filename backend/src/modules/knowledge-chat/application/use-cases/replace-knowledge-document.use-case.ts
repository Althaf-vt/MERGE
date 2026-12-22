import { Inject, Injectable } from '@nestjs/common';
import { KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';
import {
  IKnowledgeDocumentProcessorPort,
  KNOWLEDGE_DOCUMENT_PROCESSOR_PORT,
} from '../interfaces/knowledge-document-processor.interface';
import { IKnowledgeIdGeneratorPort, KNOWLEDGE_ID_GENERATOR_PORT } from '../interfaces/knowledge-id-generator.interface';
import {
  IKnowledgeIngestionQueuePort,
  KNOWLEDGE_INGESTION_QUEUE_PORT,
} from '../interfaces/knowledge-ingestion-queue.interface';
import { IKnowledgeStoragePort, KNOWLEDGE_STORAGE_PORT } from '../interfaces/knowledge-storage.interface';
import {
  IReplaceKnowledgeDocumentUseCase,
  ReplaceKnowledgeDocumentCommand,
} from '../interfaces/replace-knowledge-document.use-case.interface';
import { KnowledgeDocumentMapper } from '../mappers/knowledge-document.mapper';
import {
  buildKnowledgeSourceKey,
  replaceCatalogDocument,
  requireCatalogDocument,
  validateKnowledgeUploadBuffer,
} from './knowledge-document-operation.helper';

@Injectable()
export class ReplaceKnowledgeDocumentUseCase implements IReplaceKnowledgeDocumentUseCase {
  constructor(
    @Inject(KNOWLEDGE_STORAGE_PORT) private readonly _storage: IKnowledgeStoragePort,
    @Inject(KNOWLEDGE_DOCUMENT_PROCESSOR_PORT) private readonly _processor: IKnowledgeDocumentProcessorPort,
    @Inject(KNOWLEDGE_INGESTION_QUEUE_PORT) private readonly _queue: IKnowledgeIngestionQueuePort,
    @Inject(KNOWLEDGE_ID_GENERATOR_PORT) private readonly _idGenerator: IKnowledgeIdGeneratorPort,
  ) {}

  async execute(command: ReplaceKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto> {
    await validateKnowledgeUploadBuffer(this._processor, command.documentId, command.mimeType, command.buffer);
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
    const nextRevision = existing.contentRevision + 1;
    const nextSourceKey = buildKnowledgeSourceKey(
      existing.audience,
      existing.documentId,
      nextRevision,
      command.mimeType,
    );

    const updated = existingDoc.requestReplacement({
      privateSourceKey: nextSourceKey,
      operationId,
      targetBuildId,
      adminId: command.adminId,
      nowIso: new Date().toISOString(),
    });

    await this._storage.uploadSourceDocument({
      key: nextSourceKey,
      buffer: command.buffer,
      contentType: command.mimeType,
    });

    await replaceCatalogDocument(this._storage, version, documents, etag, updated);

    await this._queue.enqueueProcessDocument({
      operationId,
      documentId: existing.documentId,
      audience: existing.audience,
      mimeType: command.mimeType,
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
