import { S3Client } from '@aws-sdk/client-s3';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { KnowledgeCatalogDocument } from '../../../domain/interfaces/knowledge-catalog.types';
import { S3KnowledgeStorageAdapter } from '../s3-knowledge-storage.adapter';

describe('S3KnowledgeStorageAdapter', () => {
  const originalEnv = process.env;
  let sendSpy: jest.SpyInstance;
  let adapter: S3KnowledgeStorageAdapter;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.KNOWLEDGE_S3_BUCKET = 'merge-knowledge-private';
    process.env.AWS_REGION = 'us-east-1';
    adapter = new S3KnowledgeStorageAdapter();
    sendSpy = jest.spyOn(S3Client.prototype, 'send');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = originalEnv;
  });

  it('returns an empty catalog with null etag when catalog key does not exist yet', async () => {
    sendSpy.mockRejectedValueOnce({ name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } });

    const snapshot = await adapter.readCatalog();

    expect(snapshot.etag).toBeNull();
    expect(snapshot.catalog.version).toBe(0);
    expect(snapshot.catalog.entries).toEqual([]);
  });

  it('uses IfNoneMatch=* on initial catalog write and IfMatch on subsequent writes', async () => {
    const catalog: KnowledgeCatalogDocument = { version: 1, updatedAt: '2026-12-22T00:00:00.000Z', entries: [] };
    const sentInputs: Array<{ IfNoneMatch?: string; IfMatch?: string }> = [];
    sendSpy.mockImplementation((cmd: { input: { IfNoneMatch?: string; IfMatch?: string } }) => {
      sentInputs.push(cmd.input);
      return Promise.resolve({ ETag: `"etag-${sentInputs.length}"` });
    });

    const firstEtag = await adapter.writeCatalog(catalog, null);
    const secondEtag = await adapter.writeCatalog(catalog, firstEtag);

    expect(firstEtag).toBe('"etag-1"');
    expect(secondEtag).toBe('"etag-2"');
    expect(sentInputs[0]?.IfNoneMatch).toBe('*');
    expect(sentInputs[1]?.IfMatch).toBe('"etag-1"');
  });

  it('throws KNOWLEDGE_DOCUMENT_CONFLICT when S3 returns PreconditionFailed (412)', async () => {
    const catalog: KnowledgeCatalogDocument = { version: 2, updatedAt: '2026-12-22T00:00:00.000Z', entries: [] };
    sendSpy.mockRejectedValueOnce({ name: 'PreconditionFailed', $metadata: { httpStatusCode: 412 } });

    await expect(adapter.writeCatalog(catalog, '"stale-etag"')).rejects.toMatchObject({
      code: ErrorCode.KNOWLEDGE_DOCUMENT_CONFLICT,
    });
  });

  it('maps NoSuchKey on readSourceDocument to KNOWLEDGE_DOCUMENT_NOT_FOUND', async () => {
    sendSpy.mockRejectedValueOnce({ name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } });

    await expect(adapter.readSourceDocument('member/doc-1/1/guide.pdf')).rejects.toBeInstanceOf(DomainException);
  });
});
