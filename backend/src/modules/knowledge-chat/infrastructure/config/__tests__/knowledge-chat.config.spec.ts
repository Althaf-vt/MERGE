import { loadKnowledgeChatConfig } from '../knowledge-chat.config';

describe('loadKnowledgeChatConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.BEDROCK_MEMBER_KB_ID;
    delete process.env.BEDROCK_MEMBER_DATA_SOURCE_ID;
    delete process.env.BEDROCK_ADMIN_KB_ID;
    delete process.env.BEDROCK_ADMIN_DATA_SOURCE_ID;
    delete process.env.BEDROCK_GENERATION_MODEL_ID;
    delete process.env.BEDROCK_GUARDRAIL_ID;
    delete process.env.BEDROCK_GUARDRAIL_VERSION;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  function setValidBaseEnv(): void {
    delete process.env.KNOWLEDGE_EMBEDDING_DIMENSION;
    delete process.env.KNOWLEDGE_GENERATION_PAID_FALLBACK;
    delete process.env.KNOWLEDGE_GENERATION_PROVIDER;
    delete process.env.KNOWLEDGE_RERANKER_ENABLED;
    delete process.env.VOYAGE_API_KEY;
    process.env.KNOWLEDGE_S3_BUCKET = 'merge-knowledge-private';
    process.env.QDRANT_URL = 'https://qdrant.example.com:6333';
    process.env.GEMINI_API_KEY = 'gemini-test-key';
    process.env.OPENROUTER_API_KEY = 'openrouter-test-key';
    process.env.KNOWLEDGE_GENERATION_MODEL = 'meta-llama/llama-3.3-70b-instruct:free';
    process.env.KNOWLEDGE_MEMBER_CHAT_ENABLED = 'true';
    process.env.KNOWLEDGE_ADMIN_CHAT_ENABLED = 'true';
  }

  it('enables member, admin, and ingestion with valid new settings and all legacy Bedrock vars absent', () => {
    setValidBaseEnv();

    const config = loadKnowledgeChatConfig();

    expect(config.embedding.isValid).toBe(true);
    expect(config.generation.isValid).toBe(true);
    expect(config.ingestionEnabled).toBe(true);
    expect(config.memberChatEnabled).toBe(true);
    expect(config.adminChatEnabled).toBe(true);
    expect(config.maxRetrievedChunks).toBe(5);
  });

  it('disables AI capabilities when embedding or generation credentials are missing', () => {
    setValidBaseEnv();
    delete process.env.GEMINI_API_KEY;

    const missingEmbeddingKey = loadKnowledgeChatConfig();
    expect(missingEmbeddingKey.embedding.isValid).toBe(false);
    expect(missingEmbeddingKey.ingestionEnabled).toBe(false);
    expect(missingEmbeddingKey.memberChatEnabled).toBe(false);
    expect(missingEmbeddingKey.adminChatEnabled).toBe(false);

    setValidBaseEnv();
    delete process.env.OPENROUTER_API_KEY;

    const missingGenKey = loadKnowledgeChatConfig();
    expect(missingGenKey.embedding.isValid).toBe(true);
    expect(missingGenKey.generation.isValid).toBe(false);
    expect(missingGenKey.ingestionEnabled).toBe(true);
    expect(missingGenKey.memberChatEnabled).toBe(false);
  });

  it('rejects paid fallback, non-free OpenRouter routes, and unknown providers', () => {
    setValidBaseEnv();
    process.env.KNOWLEDGE_GENERATION_PAID_FALLBACK = 'true';
    expect(loadKnowledgeChatConfig().generation.isValid).toBe(false);

    setValidBaseEnv();
    process.env.KNOWLEDGE_GENERATION_MODEL = 'openai/gpt-4o';
    expect(loadKnowledgeChatConfig().generation.isValid).toBe(false);

    setValidBaseEnv();
    process.env.KNOWLEDGE_GENERATION_PROVIDER = 'unknown-provider';
    expect(loadKnowledgeChatConfig().generation.isValid).toBe(false);
  });

  it('rejects invalid embedding dimensions and allows independent generation model changes', () => {
    setValidBaseEnv();
    process.env.KNOWLEDGE_EMBEDDING_DIMENSION = '999';
    const invalidDim = loadKnowledgeChatConfig();
    expect(invalidDim.embedding.isValid).toBe(false);
    expect(invalidDim.ingestionEnabled).toBe(false);

    setValidBaseEnv();
    process.env.KNOWLEDGE_GENERATION_MODEL = 'openrouter/free';
    expect(loadKnowledgeChatConfig().generation.isValid).toBe(true);

    setValidBaseEnv();
    process.env.KNOWLEDGE_GENERATION_MODEL = 'google/gemma-3-27b-it:free';
    const updatedGen = loadKnowledgeChatConfig();
    expect(updatedGen.embedding.model).toBe('gemini-embedding-001');
    expect(updatedGen.embedding.dimension).toBe(768);
    expect(updatedGen.generation.model).toBe('google/gemma-3-27b-it:free');
    expect(updatedGen.retrievalCandidateLimit).toBe(15);
    expect(updatedGen.rrfK).toBe(60);
  });

  it('validates Qdrant URL and reranker credentials cleanly', () => {
    setValidBaseEnv();
    delete process.env.QDRANT_URL;
    expect(loadKnowledgeChatConfig().ingestionEnabled).toBe(false);
    expect(loadKnowledgeChatConfig().memberChatEnabled).toBe(false);

    setValidBaseEnv();
    process.env.KNOWLEDGE_RERANKER_ENABLED = 'true';
    expect(loadKnowledgeChatConfig().reranker.isValid).toBe(false);

    process.env.VOYAGE_API_KEY = 'voyage-test-key';
    expect(loadKnowledgeChatConfig().reranker.isValid).toBe(true);
  });
});
