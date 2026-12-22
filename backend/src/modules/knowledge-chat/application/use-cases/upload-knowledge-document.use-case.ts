import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { INITIAL_CONTENT_REVISION } from '../../domain/constants/knowledge-chat.constant';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import {
  KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS,
  KNOWLEDGE_UPLOAD_LIMITS,
} from '../../domain/constants/knowledge-document-management.constant';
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
  IUploadKnowledgeDocumentUseCase,
  UploadKnowledgeDocumentCommand,
} from '../interfaces/upload-knowledge-document.use-case.interface';
import { KnowledgeDocumentMapper } from '../mappers/knowledge-document.mapper';
import {
  buildKnowledgeSourceKey,
  validateKnowledgeAccessGroup,
  validateKnowledgeUploadBuffer,
} from './knowledge-document-operation.helper';

@Injectable()
export class UploadKnowledgeDocumentUseCase implements IUploadKnowledgeDocumentUseCase {
  constructor(
    @Inject(KNOWLEDGE_STORAGE_PORT) private readonly _storage: IKnowledgeStoragePort,
    @Inject(KNOWLEDGE_DOCUMENT_PROCESSOR_PORT) private readonly _processor: IKnowledgeDocumentProcessorPort,
    @Inject(KNOWLEDGE_INGESTION_QUEUE_PORT) private readonly _queue: IKnowledgeIngestionQueuePort,
    @Inject(KNOWLEDGE_ID_GENERATOR_PORT) private readonly _idGenerator: IKnowledgeIdGeneratorPort,
  ) {}

  async execute(command: UploadKnowledgeDocumentCommand): Promise<KnowledgeDocumentOperationAcceptedDto> {
    validateKnowledgeAccessGroup(command.audience, command.requiredAccessGroup);
    await validateKnowledgeUploadBuffer(this._processor, command.title, command.mimeType, command.buffer);

    const documentId = this._idGenerator.generateId();
    const operationId = command.operationKey?.trim() || this._idGenerator.generateId();
    const targetBuildId = this._idGenerator.generateId();
    const sourceKey = buildKnowledgeSourceKey(command.audience, documentId, INITIAL_CONTENT_REVISION, command.mimeType);

    const entity = KnowledgeDocument.uploadNew({
      documentId,
      title: command.title,
      audience: command.audience,
      requiredAccessGroup: command.requiredAccessGroup,
      effectiveFrom: command.effectiveFrom,
      effectiveUntil: command.effectiveUntil,
      privateSourceKey: sourceKey,
      operationId,
      targetBuildId,
      adminId: command.adminId,
      nowIso: new Date().toISOString(),
    });

    await this._storage.uploadSourceDocument({
      key: sourceKey,
      buffer: command.buffer,
      contentType: command.mimeType,
    });

    await this._appendCatalogDocumentWithRetry(entity);

    await this._queue.enqueueProcessDocument({
      operationId,
      documentId,
      audience: command.audience,
      mimeType: command.mimeType,
      targetBuildId,
      supersededBuildId: null,
      supersededSourceKey: null,
    });

    return KnowledgeDocumentMapper.toOperationAcceptedDto(documentId, operationId, entity.toSnapshot().status);
  }

  private async _appendCatalogDocumentWithRetry(document: KnowledgeDocument): Promise<void> {
    for (let attempt = 1; attempt <= KNOWLEDGE_UPLOAD_LIMITS.CATALOG_CAS_ATTEMPTS; attempt += 1) {
      const { version, documents, etag } = await this._storage.readCatalog();
      if (documents.some((item) => item.documentId === document.documentId)) {
        throw new DomainException(
          ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
          KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.DUPLICATE_DOCUMENT_ID,
        );
      }
      try {
        await this._storage.writeCatalog(version + 1, [...documents, document], etag);
        return;
      } catch (error: unknown) {
        if (error instanceof DomainException && error.code === ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT) {
          continue;
        }
        throw error;
      }
    }
    throw new DomainException(
      ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
      KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS.CATALOG_WRITE_CONFLICT,
    );
  }
}
