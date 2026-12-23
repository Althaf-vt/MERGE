import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS } from '../../domain/constants/knowledge-document-management.constant';
import { KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';
import {
  DeleteKnowledgeDocumentCommand,
  IDeleteKnowledgeDocumentUseCase,
} from '../interfaces/delete-knowledge-document.use-case.interface';
import { IKnowledgeIdGeneratorPort, KNOWLEDGE_ID_GENERATOR_PORT } from '../interfaces/knowledge-id-generator.interface';
import {
  IKnowledgeIngestionQueuePort,
  KNOWLEDGE_INGESTION_QUEUE_PORT,
} from '../interfaces/knowledge-ingestion-queue.interface';
import { IKnowledgeStoragePort, KNOWLEDGE_STORAGE_PORT } from '../interfaces/knowledge-storage.interface';
import { KnowledgeDocumentMapper } from '../mappers/knowledge-document.mapper';
import {
  inferMimeFromSourceKey,
  replaceCatalogDocument,
  requireCatalogDocument,
} from './knowledge-document-operation.helper';

@Injectable()
export class DeleteKnowledgeDocumentUseCase implements IDeleteKnowledgeDocumentUseCase {
  constructor(
    @Inject(KNOWLEDGE_STORAGE_PORT) private readonly _storage: IKnowledgeStoragePort,
    @Inject(KNOWLEDGE_INGESTION_QUEUE_PORT) private readonly _queue: IKnowledgeIngestionQueuePort,
    @Inject(KNOWLEDGE_ID_GENERATOR_PORT) private readonly _idGenerator: IKnowledgeIdGeneratorPort,
  ) {}

  async execute(command: DeleteKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto> {
    const { version, documents, etag } = await this._storage.readCatalog();
    const existingDoc = requireCatalogDocument(documents, command.documentId);
    const existing = existingDoc.toSnapshot();

    if (command.confirmTitle.trim() !== existing.title) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.TITLE_CONFIRMATION_MISMATCH,
      );
    }

    const operationId = command.operationKey?.trim() || this._idGenerator.generateId();
    if (existing.pendingOperation?.operationId === operationId) {
      return KnowledgeDocumentMapper.toOperationAcceptedDto(
        existing.documentId,
        existing.pendingOperation.operationId,
        existing.status,
      );
    }

    const targetBuildId = existing.activeBuildId ?? existing.pendingOperation?.targetBuildId ?? '';
    const updated = existingDoc.withdrawForDeletion({
      operationId,
      targetBuildId,
      adminId: command.adminId,
      nowIso: new Date().toISOString(),
    });

    await replaceCatalogDocument(this._storage, version, documents, etag, updated);

    await this._queue.enqueueDeleteDocument({
      operationId,
      documentId: existing.documentId,
      audience: existing.audience,
      mimeType: inferMimeFromSourceKey(existing.privateSourceKey),
      targetBuildId,
      supersededBuildId: existing.pendingOperation?.targetBuildId ?? null,
      supersededSourceKey: existing.privateSourceKey,
    });

    return KnowledgeDocumentMapper.toOperationAcceptedDto(
      existing.documentId,
      operationId,
      updated.toSnapshot().status,
    );
  }
}
