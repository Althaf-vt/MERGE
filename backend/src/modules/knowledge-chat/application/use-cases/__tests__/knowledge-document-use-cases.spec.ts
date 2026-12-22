import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { KNOWLEDGE_MEMBER_ACCESS_GROUP } from '../../../domain/constants/knowledge-access-groups.constant';
import { KnowledgeDocument } from '../../../domain/entities/knowledge-document.entity';
import { KnowledgeCatalogEntry } from '../../../domain/interfaces/knowledge-catalog.types';
import { IKnowledgeDocumentProcessorPort } from '../../interfaces/knowledge-document-processor.interface';
import { IKnowledgeIdGeneratorPort } from '../../interfaces/knowledge-id-generator.interface';
import { IKnowledgeIngestionQueuePort } from '../../interfaces/knowledge-ingestion-queue.interface';
import { IKnowledgeStoragePort } from '../../interfaces/knowledge-storage.interface';
import { DeleteKnowledgeDocumentUseCase } from '../delete-knowledge-document.use-case';
import { ListKnowledgeDocumentsUseCase } from '../list-knowledge-documents.use-case';
import { ReEmbedKnowledgeDocumentUseCase } from '../re-embed-knowledge-document.use-case';
import { ReplaceKnowledgeDocumentUseCase } from '../replace-knowledge-document.use-case';
import { UploadKnowledgeDocumentUseCase } from '../upload-knowledge-document.use-case';

describe('Knowledge Document Admin Use Cases (SRP/ISP)', () => {
  const readyEntry: KnowledgeCatalogEntry = {
    documentId: 'doc-1',
    title: 'Matching Guide',
    audience: 'member',
    requiredAccessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
    effectiveFrom: null,
    effectiveUntil: null,
    privateSourceKey: 'member/doc-1/1/source.md',
    contentRevision: 1,
    activeBuildId: 'build-1',
    activeProfileId: 'gemini-gemini-embedding-001-d768',
    pendingOperation: null,
    status: 'ready',
    updatedAt: '2026-12-22T00:00:00.000Z',
    updatedByAdminId: 'admin-1',
  };

  function createHarness() {
    const uploadSourceDocument = jest.fn().mockResolvedValue(undefined);
    const copySourceDocument = jest.fn().mockResolvedValue(undefined);
    const readCatalog = jest.fn().mockResolvedValue({
      version: 1,
      updatedAt: '2026-12-22T00:00:00.000Z',
      documents: [KnowledgeDocument.reconstitute(readyEntry)],
      etag: '"etag-1"',
    });
    const writeCatalog = jest.fn().mockResolvedValue('"etag-2"');
    const storage: jest.Mocked<IKnowledgeStoragePort> = {
      uploadSourceDocument,
      copySourceDocument,
      readSourceDocument: jest.fn(),
      deleteSourceDocument: jest.fn(),
      readCatalog,
      writeCatalog,
    };
    const splitDocument = jest.fn().mockResolvedValue([{ ordinal: 0, text: 'Content', section: 'Intro', page: null }]);
    const processor: jest.Mocked<IKnowledgeDocumentProcessorPort> = { splitDocument };
    const enqueueProcessDocument = jest.fn().mockResolvedValue(undefined);
    const enqueueDeleteDocument = jest.fn().mockResolvedValue(undefined);
    const queue: jest.Mocked<IKnowledgeIngestionQueuePort> = {
      enqueueProcessDocument,
      enqueueDeleteDocument,
    };
    let seq = 0;
    const idGenerator: jest.Mocked<IKnowledgeIdGeneratorPort> = {
      generateId: jest.fn(() => {
        seq += 1;
        return `id-${seq}`;
      }),
    };

    return {
      listUseCase: new ListKnowledgeDocumentsUseCase(storage),
      uploadUseCase: new UploadKnowledgeDocumentUseCase(storage, processor, queue, idGenerator),
      replaceUseCase: new ReplaceKnowledgeDocumentUseCase(storage, processor, queue, idGenerator),
      deleteUseCase: new DeleteKnowledgeDocumentUseCase(storage, queue, idGenerator),
      reEmbedUseCase: new ReEmbedKnowledgeDocumentUseCase(storage, queue, idGenerator),
      uploadSourceDocument,
      copySourceDocument,
      readCatalog,
      writeCatalog,
      enqueueProcessDocument,
      enqueueDeleteDocument,
    };
  }

  it('lists documents via ListKnowledgeDocumentsUseCase', async () => {
    const { listUseCase } = createHarness();
    const docs = await listUseCase.execute();
    expect(docs).toHaveLength(1);
    expect(docs[0]?.documentId).toBe('doc-1');
  });

  it('validates, uploads, updates catalog, and enqueues new document uploads', async () => {
    const { uploadUseCase, uploadSourceDocument, writeCatalog, enqueueProcessDocument } = createHarness();

    const accepted = await uploadUseCase.execute({
      adminId: 'admin-1',
      title: 'Billing Guide',
      audience: 'member',
      requiredAccessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
      effectiveFrom: null,
      effectiveUntil: null,
      mimeType: 'text/markdown',
      buffer: Buffer.from('# Billing\nDetails here.', 'utf-8'),
    });

    expect(accepted.status).toBe('processing');
    expect(accepted.documentId).toBe('id-1');
    expect(accepted.operationId).toBe('id-2');
    expect(uploadSourceDocument).toHaveBeenCalledTimes(1);
    expect(writeCatalog).toHaveBeenCalledTimes(1);
    expect(enqueueProcessDocument).toHaveBeenCalledTimes(1);
  });

  it('rejects unsupported file types without touching S3 or queue', async () => {
    const { uploadUseCase, uploadSourceDocument, enqueueProcessDocument } = createHarness();

    await expect(
      uploadUseCase.execute({
        adminId: 'admin-1',
        title: 'Bad',
        audience: 'member',
        requiredAccessGroup: KNOWLEDGE_MEMBER_ACCESS_GROUP,
        effectiveFrom: null,
        effectiveUntil: null,
        mimeType: 'application/octet-stream',
        buffer: Buffer.from('bad'),
      }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });

    expect(uploadSourceDocument).not.toHaveBeenCalled();
    expect(enqueueProcessDocument).not.toHaveBeenCalled();
  });

  it('deduplicates matching operationKey and throws conflict on competing replace', async () => {
    const { replaceUseCase, readCatalog, enqueueProcessDocument } = createHarness();
    const pendingEntry: KnowledgeCatalogEntry = {
      ...readyEntry,
      status: 'processing',
      pendingOperation: {
        operationId: 'op-active',
        type: 'replace',
        targetRevision: 2,
        targetBuildId: 'build-2',
        startedAt: '2026-12-22T00:01:00.000Z',
      },
    };
    readCatalog.mockResolvedValue({
      version: 2,
      updatedAt: '2026-12-22T00:01:00.000Z',
      documents: [KnowledgeDocument.reconstitute(pendingEntry)],
      etag: '"etag-2"',
    });

    const deduped = await replaceUseCase.execute({
      adminId: 'admin-1',
      documentId: 'doc-1',
      operationKey: 'op-active',
      mimeType: 'text/markdown',
      buffer: Buffer.from('# Updated', 'utf-8'),
    });
    expect(deduped.operationId).toBe('op-active');
    expect(enqueueProcessDocument).not.toHaveBeenCalled();

    await expect(
      replaceUseCase.execute({
        adminId: 'admin-2',
        documentId: 'doc-1',
        operationKey: 'op-other',
        mimeType: 'text/markdown',
        buffer: Buffer.from('# Competing', 'utf-8'),
      }),
    ).rejects.toMatchObject({ code: ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT });
  });

  it('requires title confirmation on delete and copies existing bytes on re-embed', async () => {
    const { deleteUseCase, reEmbedUseCase, copySourceDocument, enqueueDeleteDocument, enqueueProcessDocument } =
      createHarness();

    await expect(
      deleteUseCase.execute({
        adminId: 'admin-1',
        documentId: 'doc-1',
        confirmTitle: 'Wrong Title',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });

    const reEmbedded = await reEmbedUseCase.execute({ adminId: 'admin-1', documentId: 'doc-1' });
    expect(reEmbedded.status).toBe('processing');
    expect(copySourceDocument).toHaveBeenCalledTimes(1);
    expect(enqueueProcessDocument).toHaveBeenCalledTimes(1);

    const deleted = await deleteUseCase.execute({
      adminId: 'admin-1',
      documentId: 'doc-1',
      confirmTitle: 'Matching Guide',
    });
    expect(deleted.status).toBe('removing');
    expect(enqueueDeleteDocument).toHaveBeenCalledTimes(1);
  });
});
