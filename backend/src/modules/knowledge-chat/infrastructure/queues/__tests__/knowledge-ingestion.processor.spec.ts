jest.mock('@nestjs/bullmq', () => ({
  Processor: () => () => undefined,
  WorkerHost: class {},
}));

import { Job } from 'bullmq';
import { IKnowledgeDocumentProcessorPort } from '../../../application/interfaces/knowledge-document-processor.interface';
import { IKnowledgeEmbeddingPort } from '../../../application/interfaces/knowledge-embedding.interface';
import { KnowledgeIngestionJobPayload } from '../../../application/interfaces/knowledge-ingestion-queue.interface';
import { IKnowledgeRateLimitPort } from '../../../application/interfaces/knowledge-rate-limit.interface';
import { IKnowledgeStoragePort } from '../../../application/interfaces/knowledge-storage.interface';
import { IKnowledgeVectorStorePort } from '../../../application/interfaces/knowledge-vector-store.interface';
import { KnowledgeDocument } from '../../../domain/entities/knowledge-document.entity';
import { KnowledgeCatalogEntry } from '../../../domain/interfaces/knowledge-catalog.types';
import { KNOWLEDGE_INGESTION_JOB_NAMES } from '../../constants/knowledge-ingestion-queue.constant';
import { KnowledgeIngestionProcessor } from '../knowledge-ingestion.processor';

describe('KnowledgeIngestionProcessor', () => {
  const baseEntry: KnowledgeCatalogEntry = {
    documentId: 'matching-guide',
    title: 'Matching Guide',
    audience: 'member',
    requiredAccessGroup: 'member-general',
    effectiveFrom: null,
    effectiveUntil: null,
    privateSourceKey: 'member/matching-guide/2/guide.md',
    contentRevision: 2,
    activeBuildId: 'build-1',
    activeProfileId: 'gemini-gemini-embedding-001-d768',
    pendingOperation: {
      operationId: 'op-2',
      type: 'replace',
      targetRevision: 2,
      targetBuildId: 'build-2',
      startedAt: '2026-12-22T00:00:00.000Z',
    },
    status: 'processing',
    updatedAt: '2026-12-22T00:00:00.000Z',
    updatedByAdminId: 'admin-1',
  };

  function createProcessorMocks() {
    const writeCatalog = jest.fn().mockResolvedValue('"etag-2"');
    const deleteSourceDocument = jest.fn().mockResolvedValue(undefined);
    const readCatalog = jest.fn().mockResolvedValue({
      version: 1,
      updatedAt: '2026-12-22T00:00:00.000Z',
      documents: [KnowledgeDocument.reconstitute(baseEntry)],
      etag: '"etag-1"',
    });
    const storage: jest.Mocked<IKnowledgeStoragePort> = {
      uploadSourceDocument: jest.fn(),
      copySourceDocument: jest.fn(),
      readSourceDocument: jest.fn().mockResolvedValue(Buffer.from('# Matching\nHow it works', 'utf-8')),
      deleteSourceDocument,
      readCatalog,
      writeCatalog,
    };
    const docProcessor: jest.Mocked<IKnowledgeDocumentProcessorPort> = {
      splitDocument: jest
        .fn()
        .mockResolvedValue([{ ordinal: 0, text: 'How it works', section: 'Matching', page: null }]),
    };
    const embedding: jest.Mocked<IKnowledgeEmbeddingPort> = {
      getActiveProfile: jest.fn().mockReturnValue({
        profileId: 'gemini-gemini-embedding-001-d768',
        provider: 'gemini',
        modelRevision: 'gemini-embedding-001',
        dimension: 768,
        documentTaskType: 'RETRIEVAL_DOCUMENT',
        queryTaskType: 'RETRIEVAL_QUERY',
        preprocessing: 'markdown-recursive-v1',
        normalizeVector: true,
      }),
      embedDocuments: jest.fn().mockResolvedValue([[0.1, 0.2]]),
      embedQuery: jest.fn(),
    };
    const upsertChunks = jest.fn().mockResolvedValue(undefined);
    const deleteChunksByBuild = jest.fn().mockResolvedValue(undefined);
    const countChunksByBuild = jest.fn().mockResolvedValue(1);
    const vectorStore: jest.Mocked<IKnowledgeVectorStorePort> = {
      upsertChunks,
      searchChunks: jest.fn(),
      deleteChunksByBuild,
      countChunksByBuild,
    };
    const rateLimit: jest.Mocked<IKnowledgeRateLimitPort> = {
      acquireSessionSlot: jest.fn(),
      reserveProviderQuota: jest.fn().mockResolvedValue(undefined),
    };

    return {
      readCatalog,
      writeCatalog,
      deleteSourceDocument,
      upsertChunks,
      deleteChunksByBuild,
      countChunksByBuild,
      worker: new KnowledgeIngestionProcessor(storage, docProcessor, embedding, vectorStore, rateLimit),
    };
  }

  it('embeds, upserts, verifies visibility, activates catalog, and cleans up superseded artifacts', async () => {
    const { worker, upsertChunks, countChunksByBuild, writeCatalog, deleteChunksByBuild, deleteSourceDocument } =
      createProcessorMocks();
    const job = {
      name: KNOWLEDGE_INGESTION_JOB_NAMES.PROCESS_DOCUMENT,
      data: {
        operationId: 'op-2',
        documentId: 'matching-guide',
        audience: 'member',
        mimeType: 'text/markdown',
        targetBuildId: 'build-2',
        supersededBuildId: 'build-1',
        supersededSourceKey: 'member/matching-guide/1/guide.md',
      },
    } as Job<KnowledgeIngestionJobPayload>;

    await worker.process(job);

    expect(upsertChunks).toHaveBeenCalledTimes(1);
    expect(countChunksByBuild).toHaveBeenCalledWith('member', 'matching-guide', 'build-2');
    expect(writeCatalog).toHaveBeenCalledTimes(1);
    expect(deleteChunksByBuild).toHaveBeenCalledWith('member', 'matching-guide', 'build-1');
    expect(deleteSourceDocument).toHaveBeenCalledWith('member/matching-guide/1/guide.md');
  });

  it('does not activate a document if a delete superseded it mid-processing', async () => {
    const { worker, readCatalog, writeCatalog } = createProcessorMocks();
    const removingEntry: KnowledgeCatalogEntry = {
      ...baseEntry,
      status: 'removing',
      activeBuildId: null,
      pendingOperation: {
        operationId: 'op-del',
        type: 'delete',
        targetRevision: 2,
        targetBuildId: 'build-2',
        startedAt: '2026-12-22T00:01:00.000Z',
      },
    };
    readCatalog
      .mockResolvedValueOnce({
        version: 1,
        updatedAt: '2026-12-22T00:00:00.000Z',
        documents: [KnowledgeDocument.reconstitute(baseEntry)],
        etag: '"etag-1"',
      })
      .mockResolvedValueOnce({
        version: 2,
        updatedAt: '2026-12-22T00:01:00.000Z',
        documents: [KnowledgeDocument.reconstitute(removingEntry)],
        etag: '"etag-2"',
      });

    const job = {
      name: KNOWLEDGE_INGESTION_JOB_NAMES.PROCESS_DOCUMENT,
      data: {
        operationId: 'op-2',
        documentId: 'matching-guide',
        audience: 'member',
        mimeType: 'text/markdown',
        targetBuildId: 'build-2',
        supersededBuildId: 'build-1',
        supersededSourceKey: null,
      },
    } as Job<KnowledgeIngestionJobPayload>;

    await worker.process(job);

    expect(writeCatalog).not.toHaveBeenCalled();
  });
});
