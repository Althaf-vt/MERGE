import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';

export const KNOWLEDGE_STORAGE_PORT = 'KNOWLEDGE_STORAGE_PORT';

export interface KnowledgeSourceUploadInput {
  readonly key: string;
  readonly buffer: Buffer;
  readonly contentType: string;
}

export interface KnowledgeCatalogSnapshot {
  readonly version: number;
  readonly updatedAt: string;
  readonly documents: readonly KnowledgeDocument[];
  readonly etag: string | null;
}

export interface IKnowledgeStoragePort {
  uploadSourceDocument(input: KnowledgeSourceUploadInput): Promise<void>;
  copySourceDocument(sourceKey: string, targetKey: string): Promise<void>;
  readSourceDocument(key: string): Promise<Buffer>;
  deleteSourceDocument(key: string): Promise<void>;
  readCatalog(): Promise<KnowledgeCatalogSnapshot>;
  writeCatalog(version: number, documents: readonly KnowledgeDocument[], expectedEtag: string | null): Promise<string>;
}
