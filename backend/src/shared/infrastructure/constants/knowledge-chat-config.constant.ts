export const KNOWLEDGE_CHAT_CONFIG_DEFAULTS = {
  AWS_REGION: 'us-east-1',
  MAX_QUESTION_CHARS: 2000,
  MAX_RETRIEVED_CHUNKS: 5,
  MAX_CONTEXT_TOKENS: 4000,
  MAX_OUTPUT_TOKENS: 800,
  MAX_CONCURRENT_PER_SESSION: 1,
  REQUEST_DEADLINE_MS: 20000,
  MAX_UPLOAD_BYTES: 10 * 1024 * 1024,
  CATALOG_S3_KEY: 'knowledge-catalog/catalog.json',

  // Atlas Vector Search Collections & Indexes
  MEMBER_CHUNKS_COLLECTION: 'kb_member_chunks',
  ADMIN_CHUNKS_COLLECTION: 'kb_admin_chunks',
  MEMBER_VECTOR_INDEX_NAME: 'kb_member_vector_index',
  ADMIN_VECTOR_INDEX_NAME: 'kb_admin_vector_index',

  // Embedding Defaults (Native Gemini)
  EMBEDDING_INTEGRATION_MODE: 'native',
  EMBEDDING_PROVIDER: 'gemini',
  EMBEDDING_ENDPOINT: 'https://generativelanguage.googleapis.com',
  EMBEDDING_MODEL: 'gemini-embedding-001',
  EMBEDDING_CREDENTIAL_REF: 'GEMINI_API_KEY',
  EMBEDDING_DIMENSION: 768,
  EMBEDDING_TIMEOUT_MS: 15000,
  EMBEDDING_FREE_RPM: 15,
  EMBEDDING_FREE_RPD: 1500,
  EMBEDDING_DOCUMENT_TASK: 'RETRIEVAL_DOCUMENT',
  EMBEDDING_QUERY_TASK: 'RETRIEVAL_QUERY',

  // Generation Defaults (OpenRouter Free Chat Model via OpenAI-compatible mode)
  GENERATION_INTEGRATION_MODE: 'openai-compatible',
  GENERATION_PROVIDER: 'openrouter',
  GENERATION_ENDPOINT: 'https://openrouter.ai/api/v1',
  GENERATION_FREE_MODEL_SUFFIX: ':free',
  GENERATION_CREDENTIAL_REF: 'OPENROUTER_API_KEY',
  GENERATION_TIMEOUT_MS: 20000,
  GENERATION_FREE_RPM: 20,
  GENERATION_FREE_RPD: 200,
} as const;

export const KNOWLEDGE_CHAT_INTEGRATION_MODES = {
  NATIVE: 'native',
  OPENAI_COMPATIBLE: 'openai-compatible',
} as const;

export const KNOWLEDGE_CHAT_ALLOWED_EMBEDDING_DIMENSIONS: readonly number[] = [256, 512, 768, 1024, 1536, 3072];

export const KNOWLEDGE_CHAT_APPROVED_PROVIDERS = {
  EMBEDDING: {
    gemini: {
      modes: ['native'] as readonly string[],
      endpoints: ['https://generativelanguage.googleapis.com'] as readonly string[],
      freeModels: ['gemini-embedding-001', 'text-embedding-004'] as readonly string[],
    },
  },
  GENERATION: {
    openrouter: {
      modes: ['openai-compatible'] as readonly string[],
      endpoints: ['https://openrouter.ai/api/v1'] as readonly string[],
    },
  },
} as const;

export const KNOWLEDGE_CHAT_INFRA_ERRORS = {
  UNSUPPORTED_EMBEDDING_DIMENSION: 'Unsupported embedding dimension for Atlas vector index:',
  STORAGE_UNAVAILABLE: 'Knowledge S3 storage is not configured.',
  CATALOG_CONFLICT: 'Knowledge catalog was modified concurrently; retry with latest version.',
  SOURCE_NOT_FOUND: 'Knowledge source document not found in S3.',
  STORAGE_OPERATION_FAILED: 'Knowledge S3 storage operation failed:',
  EMPTY_CATALOG_BODY: 'Knowledge catalog object in S3 has an empty body.',
} as const;
