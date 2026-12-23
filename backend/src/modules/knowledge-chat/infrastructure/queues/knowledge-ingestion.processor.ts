import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Job } from 'bullmq';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  IKnowledgeDocumentProcessorPort,
  KNOWLEDGE_DOCUMENT_PROCESSOR_PORT,
} from '../../application/interfaces/knowledge-document-processor.interface';
import {
  IKnowledgeEmbeddingPort,
  KNOWLEDGE_EMBEDDING_PORT,
} from '../../application/interfaces/knowledge-embedding.interface';
import { KnowledgeIngestionJobPayload } from '../../application/interfaces/knowledge-ingestion-queue.interface';
import {
  IKnowledgeRateLimitPort,
  KNOWLEDGE_RATE_LIMIT_PORT,
} from '../../application/interfaces/knowledge-rate-limit.interface';
import {
  IKnowledgeStoragePort,
  KNOWLEDGE_STORAGE_PORT,
} from '../../application/interfaces/knowledge-storage.interface';
import {
  IKnowledgeVectorStorePort,
  KNOWLEDGE_VECTOR_STORE_PORT,
  KnowledgeVectorChunkRecord,
} from '../../application/interfaces/knowledge-vector-store.interface';
import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';
import {
  KNOWLEDGE_INGESTION_DEFAULTS,
  KNOWLEDGE_INGESTION_JOB_NAMES,
  KNOWLEDGE_INGESTION_QUEUE_NAME,
  KNOWLEDGE_QUEUE_ERRORS,
} from '../constants/knowledge-ingestion-queue.constant';
import { buildDeterministicChunkId } from '../persistence/knowledge-chunk-id.helper';

@Processor(KNOWLEDGE_INGESTION_QUEUE_NAME)
export class KnowledgeIngestionProcessor extends WorkerHost implements OnApplicationBootstrap {
  private readonly _logger = new Logger(KnowledgeIngestionProcessor.name);

  constructor(
    @Inject(KNOWLEDGE_STORAGE_PORT) private readonly _storage: IKnowledgeStoragePort,
    @Inject(KNOWLEDGE_DOCUMENT_PROCESSOR_PORT) private readonly _processor: IKnowledgeDocumentProcessorPort,
    @Inject(KNOWLEDGE_EMBEDDING_PORT) private readonly _embedding: IKnowledgeEmbeddingPort,
    @Inject(KNOWLEDGE_VECTOR_STORE_PORT) private readonly _vectorStore: IKnowledgeVectorStorePort,
    @Inject(KNOWLEDGE_RATE_LIMIT_PORT) private readonly _rateLimit: IKnowledgeRateLimitPort,
  ) {
    super();
  }

  onApplicationBootstrap(): void {
    this.worker.concurrency = KNOWLEDGE_INGESTION_DEFAULTS.WORKER_CONCURRENCY;
  }

  async process(job: Job<KnowledgeIngestionJobPayload>): Promise<void> {
    if (job.name === KNOWLEDGE_INGESTION_JOB_NAMES.DELETE_DOCUMENT) {
      await this._handleDeleteDocument(job.data);
      return;
    }
    if (job.name === KNOWLEDGE_INGESTION_JOB_NAMES.PROCESS_DOCUMENT) {
      await this._handleProcessDocument(job.data);
    }
  }

  private async _handleProcessDocument(payload: KnowledgeIngestionJobPayload): Promise<void> {
    const { documents } = await this._storage.readCatalog();
    const doc = documents.find((item) => item.documentId === payload.documentId);
    if (!doc) return;
    const entry = doc.toSnapshot();
    if (entry.status === 'removing' || entry.status === 'withdrawn') return;
    if (entry.pendingOperation?.operationId !== payload.operationId) return;

    try {
      const buffer = await this._storage.readSourceDocument(entry.privateSourceKey);
      const textChunks = await this._processor.splitDocument({
        documentId: entry.documentId,
        title: entry.title,
        mimeType: payload.mimeType,
        buffer,
      });

      const config = loadKnowledgeChatConfig();
      const profile = this._embedding.getActiveProfile();
      const records: KnowledgeVectorChunkRecord[] = [];

      for (let i = 0; i < textChunks.length; i += KNOWLEDGE_INGESTION_DEFAULTS.EMBEDDING_BATCH_SIZE) {
        const batch = textChunks.slice(i, i + KNOWLEDGE_INGESTION_DEFAULTS.EMBEDDING_BATCH_SIZE);
        await this._rateLimit.reserveProviderQuota(
          'embedding',
          config.embedding.freeQuota.requestsPerMinute,
          config.embedding.freeQuota.requestsPerDay,
        );
        const vectors = await this._embedding.embedDocuments(batch.map((c) => c.text));
        for (let j = 0; j < batch.length; j += 1) {
          const chunk = batch[j];
          records.push({
            chunkId: buildDeterministicChunkId(
              entry.documentId,
              entry.contentRevision,
              payload.targetBuildId,
              chunk.ordinal,
            ),
            documentId: entry.documentId,
            revision: entry.contentRevision,
            buildId: payload.targetBuildId,
            ordinal: chunk.ordinal,
            text: chunk.text,
            vector: vectors[j],
            profileId: profile.profileId,
            audience: entry.audience,
            accessGroup: entry.requiredAccessGroup,
            effectiveFrom: entry.effectiveFrom ? new Date(entry.effectiveFrom) : null,
            effectiveUntil: entry.effectiveUntil ? new Date(entry.effectiveUntil) : null,
            citationTitle: entry.title,
            citationSection: chunk.section,
            citationPage: chunk.page,
          });
        }
      }

      await this._vectorStore.upsertChunks(entry.audience, records);
      await this._verifyBuildVisibility(entry.audience, entry.documentId, payload.targetBuildId, records.length);

      const activated = await this._updateCatalogDocumentWithRetry(payload.documentId, (current) => {
        const snap = current.toSnapshot();
        if (snap.status === 'removing' || snap.status === 'withdrawn') return null;
        if (snap.pendingOperation?.operationId !== payload.operationId) return null;
        return current.completeBuild({
          operationId: payload.operationId,
          buildId: payload.targetBuildId,
          profileId: profile.profileId,
          nowIso: new Date().toISOString(),
        });
      });

      if (activated) {
        await this._cleanupSupersededArtifacts(entry.audience, entry.documentId, payload);
      }
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this._logger.error(
        `Ingestion failed for documentId=${payload.documentId} op=${payload.operationId}: ${message}`,
        stack,
      );
      await this._updateCatalogDocumentWithRetry(payload.documentId, (current) => {
        if (current.toSnapshot().pendingOperation?.operationId !== payload.operationId) return null;
        return current.markOperationFailed(payload.operationId, new Date().toISOString());
      });
      throw error;
    }
  }

  private async _handleDeleteDocument(payload: KnowledgeIngestionJobPayload): Promise<void> {
    try {
      await this._vectorStore.deleteChunksByBuild(payload.audience, payload.documentId, payload.targetBuildId);
      if (payload.supersededBuildId) {
        await this._vectorStore.deleteChunksByBuild(payload.audience, payload.documentId, payload.supersededBuildId);
      }
      if (payload.supersededSourceKey) {
        await this._storage.deleteSourceDocument(payload.supersededSourceKey);
      }

      await this._updateCatalogDocumentWithRetry(payload.documentId, (current) => {
        if (current.toSnapshot().pendingOperation?.operationId !== payload.operationId) return null;
        return current.completeDeletionCleanup(payload.operationId, new Date().toISOString());
      });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      const stack = error instanceof Error ? error.stack : undefined;
      this._logger.error(
        `Deletion failed for documentId=${payload.documentId} op=${payload.operationId}: ${message}`,
        stack,
      );
      await this._updateCatalogDocumentWithRetry(payload.documentId, (current) => {
        if (current.toSnapshot().pendingOperation?.operationId !== payload.operationId) return null;
        return current.markOperationFailed(payload.operationId, new Date().toISOString());
      });
      throw error;
    }
  }

  private async _verifyBuildVisibility(
    audience: KnowledgeAudience,
    documentId: string,
    buildId: string,
    expectedCount: number,
  ): Promise<void> {
    for (let attempt = 1; attempt <= KNOWLEDGE_INGESTION_DEFAULTS.VISIBILITY_POLL_ATTEMPTS; attempt += 1) {
      const count = await this._vectorStore.countChunksByBuild(audience, documentId, buildId);
      if (count >= expectedCount) return;
      if (attempt < KNOWLEDGE_INGESTION_DEFAULTS.VISIBILITY_POLL_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, KNOWLEDGE_INGESTION_DEFAULTS.VISIBILITY_POLL_DELAY_MS));
      }
    }
    throw new DomainException(ErrorCode.KNOWLEDGE_INGESTION_FAILED, KNOWLEDGE_QUEUE_ERRORS.BUILD_VISIBILITY_TIMEOUT);
  }

  private async _cleanupSupersededArtifacts(
    audience: KnowledgeAudience,
    documentId: string,
    payload: KnowledgeIngestionJobPayload,
  ): Promise<void> {
    if (payload.supersededBuildId && payload.supersededBuildId !== payload.targetBuildId) {
      await this._vectorStore.deleteChunksByBuild(audience, documentId, payload.supersededBuildId);
    }
    if (payload.supersededSourceKey) {
      await this._storage.deleteSourceDocument(payload.supersededSourceKey);
    }
  }

  private async _updateCatalogDocumentWithRetry(
    documentId: string,
    transform: (document: KnowledgeDocument) => KnowledgeDocument | null,
  ): Promise<boolean> {
    for (let attempt = 1; attempt <= KNOWLEDGE_INGESTION_DEFAULTS.CATALOG_CAS_ATTEMPTS; attempt += 1) {
      const { version, documents, etag } = await this._storage.readCatalog();
      const target = documents.find((item) => item.documentId === documentId);
      if (!target) return false;
      const updated = transform(target);
      if (!updated) return false;

      const nextDocuments = documents.map((item) => (item.documentId === documentId ? updated : item));
      try {
        await this._storage.writeCatalog(version + 1, nextDocuments, etag);
        return true;
      } catch (error: unknown) {
        if (error instanceof DomainException && error.code === ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT) {
          continue;
        }
        throw error;
      }
    }
    return false;
  }
}
