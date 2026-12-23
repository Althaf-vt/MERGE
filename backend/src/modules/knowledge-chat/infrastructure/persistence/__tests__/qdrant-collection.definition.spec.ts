import { EmbeddingProfile } from '../../../domain/interfaces/embedding-profile.types';
import { EmbeddingProfileVo } from '../../../domain/value-objects/embedding-profile.vo';
import { loadKnowledgeChatConfig } from '../../config/knowledge-chat.config';
import { KNOWLEDGE_CHUNK_BSON_FIELDS } from '../../constants/knowledge-chunk-persistence.constant';
import { buildDeterministicChunkId } from '../knowledge-chunk-id.helper';
import { buildQdrantCollectionDefinitions } from '../qdrant-collection.definition';

describe('QdrantCollectionDefinition & EmbeddingProfile', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.KNOWLEDGE_S3_BUCKET = 'merge-knowledge-private';
    process.env.QDRANT_URL = 'https://qdrant.example.com:6333';
    process.env.GEMINI_API_KEY = 'gemini-test-key';
    process.env.OPENROUTER_API_KEY = 'openrouter-test-key';
    process.env.KNOWLEDGE_GENERATION_MODEL = 'meta-llama/llama-3.3-70b-instruct:free';
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('builds separate member and admin Qdrant collections with dense, sparse BM25, and payload indexes', () => {
    const config = loadKnowledgeChatConfig();
    const collections = buildQdrantCollectionDefinitions(config);

    expect(collections.member.collectionName).toBe('kb_member_chunks');
    expect(collections.admin.collectionName).toBe('kb_admin_chunks');
    expect(collections.admin.vectors.dense).toEqual({ size: 768, distance: 'Cosine' });
    expect(collections.admin.sparseVectors.bm25).toEqual({ modifier: 'idf' });
    expect(collections.admin.payloadIndexes.map((idx) => idx.fieldName)).toEqual([
      KNOWLEDGE_CHUNK_BSON_FIELDS.AUDIENCE,
      KNOWLEDGE_CHUNK_BSON_FIELDS.ACCESS_GROUP,
      KNOWLEDGE_CHUNK_BSON_FIELDS.BUILD_ID,
      KNOWLEDGE_CHUNK_BSON_FIELDS.PROFILE_ID,
    ]);
  });

  it('throws when building Qdrant collections with an unsupported dimension', () => {
    process.env.KNOWLEDGE_EMBEDDING_DIMENSION = '999';
    const config = loadKnowledgeChatConfig();
    expect(() => buildQdrantCollectionDefinitions(config)).toThrow('999');
  });

  it('treats same-dimension profiles with different model/preprocessing/task pairing as incompatible', () => {
    const baseProfile: EmbeddingProfile = {
      profileId: 'gemini-emb-v1-768',
      provider: 'gemini',
      modelRevision: 'gemini-embedding-001',
      dimension: 768,
      documentTaskType: 'RETRIEVAL_DOCUMENT',
      queryTaskType: 'RETRIEVAL_QUERY',
      preprocessing: 'markdown-recursive-v1',
      normalizeVector: true,
    };

    const sameDimensionDifferentPrep: EmbeddingProfile = {
      ...baseProfile,
      profileId: 'gemini-emb-v2-768',
      preprocessing: 'markdown-recursive-v2',
    };

    expect(EmbeddingProfileVo.create(baseProfile).isCompatibleWith(EmbeddingProfileVo.create(baseProfile))).toBe(true);
    expect(
      EmbeddingProfileVo.create(baseProfile).isCompatibleWith(EmbeddingProfileVo.create(sameDimensionDifferentPrep)),
    ).toBe(false);
  });

  it('builds deterministic chunk IDs keyed by document, revision, build, and ordinal', () => {
    const id1 = buildDeterministicChunkId('doc-1', 2, 'build-a', 0);
    const id2 = buildDeterministicChunkId('doc-1', 2, 'build-b', 0);
    expect(id1).toBe('doc-1:r2:bbuild-a:c0');
    expect(id1).not.toBe(id2);
  });
});
