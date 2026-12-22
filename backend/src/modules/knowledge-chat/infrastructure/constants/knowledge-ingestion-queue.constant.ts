export const KNOWLEDGE_INGESTION_QUEUE_NAME = 'knowledge-ingestion';

export const KNOWLEDGE_INGESTION_JOB_NAMES = {
  PROCESS_DOCUMENT: 'process-document',
  DELETE_DOCUMENT: 'delete-document',
} as const;

export const KNOWLEDGE_INGESTION_DEFAULTS = {
  WORKER_CONCURRENCY: 1,
  JOB_ATTEMPTS: 3,
  BACKOFF_TYPE: 'exponential',
  BACKOFF_DELAY_MS: 2000,
  CATALOG_CAS_ATTEMPTS: 3,
  EMBEDDING_BATCH_SIZE: 32,
  VISIBILITY_POLL_ATTEMPTS: 3,
  VISIBILITY_POLL_DELAY_MS: 250,
} as const;

export const KNOWLEDGE_RATE_LIMIT_CONSTANTS = {
  KEY_PREFIX: 'knowledge-chat',
  INFLIGHT_KEY_SEGMENT: 'inflight',
  QUOTA_MINUTE_SEGMENT: 'rpm',
  QUOTA_DAY_SEGMENT: 'rpd',
  CONCURRENCY_TTL_SECONDS: 30,
  MINUTE_TTL_SECONDS: 60,
  DAY_TTL_SECONDS: 86400,
} as const;

export const KNOWLEDGE_QUEUE_ERRORS = {
  CONCURRENCY_LIMIT_EXCEEDED: 'Another knowledge request is already in progress for this session.',
  PROVIDER_QUOTA_EXCEEDED: 'Knowledge AI free-tier quota has been reached. Please try again later.',
  RATE_LIMITER_UNAVAILABLE: 'Knowledge rate limiter is unavailable.',
  BUILD_VISIBILITY_TIMEOUT: 'Indexed chunks were not visible in vector store before activation deadline.',
} as const;
