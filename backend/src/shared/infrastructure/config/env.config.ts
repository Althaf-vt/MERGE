import * as path from 'path';
import { AI_CONFIG_DEFAULTS } from '../constants/ai-config.constant';
import { BIOMETRIC_SERVICE_DEFAULTS } from '../constants/biometric-service-config.constant';
import { AADHAAR_PKI_CONFIG_DEFAULTS } from '../constants/aadhaar-pki-config.constant';
import { CHAT_CONFIG_DEFAULTS } from '../constants/chat-config.constant';
import { SUPPORT_API_DEFAULTS } from '../constants/support-api-config.constant';
import { SUPPORT_QUEUE_DEFAULTS } from '../constants/support-queue-config.constant';
import { KNOWLEDGE_CHAT_CONFIG_DEFAULTS } from '../constants/knowledge-chat-config.constant';

function readPositiveInteger(value: string | undefined, fallback: number, minimum = 1): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= minimum ? parsed : fallback;
}

function readOptionalTrimmedString(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function readNonNegativeNumber(value: string | undefined, fallback: number): number {
  const trimmed = readOptionalTrimmedString(value);
  if (!trimmed) return fallback;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

// Centralized infrastructure and environment configuration.
// Encapsulates environment variable retrieval with validated fallbacks and type-coercion.
export const EnvConfig = {
  // Database
  database: {
    get mongoUri(): string {
      return process.env.MONGO_URI || 'mongodb://localhost:27017/merge_db';
    },
  },

  // Redis
  redis: {
    get uri(): string {
      if (process.env.REDIS_URI) return process.env.REDIS_URI;
      if (process.env.REDIS_URL) return process.env.REDIS_URL;
      const host = process.env.REDIS_HOST || 'localhost';
      const port = Number(process.env.REDIS_PORT) || 6379;
      return `redis://${host}:${port}`;
    },
    get host(): string {
      return process.env.REDIS_HOST || 'localhost';
    },
    get port(): number {
      return Number(process.env.REDIS_PORT) || 6379;
    },
  },

  supportQueue: {
    recoveryIntervalMs: SUPPORT_QUEUE_DEFAULTS.RECOVERY_INTERVAL_MS,
    get concurrency(): number {
      return readPositiveInteger(
        process.env.SUPPORT_QUEUE_CONCURRENCY,
        SUPPORT_QUEUE_DEFAULTS.CONCURRENCY,
        SUPPORT_QUEUE_DEFAULTS.MIN_CONCURRENCY,
      );
    },
    get drainLimit(): number {
      return readPositiveInteger(process.env.SUPPORT_QUEUE_DRAIN_LIMIT, SUPPORT_QUEUE_DEFAULTS.DRAIN_LIMIT);
    },
    get recoveryPageSize(): number {
      return readPositiveInteger(
        process.env.SUPPORT_QUEUE_RECOVERY_PAGE_SIZE,
        SUPPORT_QUEUE_DEFAULTS.RECOVERY_PAGE_SIZE,
      );
    },
    get recoveryPagesPerSource(): number {
      return readPositiveInteger(
        process.env.SUPPORT_QUEUE_RECOVERY_PAGES_PER_SOURCE,
        SUPPORT_QUEUE_DEFAULTS.RECOVERY_PAGES_PER_SOURCE,
      );
    },
    get recoveryLeaseDurationMs(): number {
      return readPositiveInteger(
        process.env.SUPPORT_QUEUE_RECOVERY_LEASE_DURATION_MS,
        SUPPORT_QUEUE_DEFAULTS.RECOVERY_LEASE_DURATION_MS,
      );
    },
    get lifecycleLimit(): number {
      return readPositiveInteger(process.env.SUPPORT_QUEUE_LIFECYCLE_LIMIT, SUPPORT_QUEUE_DEFAULTS.LIFECYCLE_LIMIT);
    },
    get alertPageSize(): number {
      return readPositiveInteger(process.env.SUPPORT_QUEUE_ALERT_PAGE_SIZE, SUPPORT_QUEUE_DEFAULTS.ALERT_PAGE_SIZE);
    },
    get alertClaimDurationMs(): number {
      return readPositiveInteger(
        process.env.SUPPORT_QUEUE_ALERT_CLAIM_DURATION_MS,
        SUPPORT_QUEUE_DEFAULTS.ALERT_CLAIM_DURATION_MS,
      );
    },
    jobOptions: {
      attempts: SUPPORT_QUEUE_DEFAULTS.ATTEMPTS,
      backoff: { type: SUPPORT_QUEUE_DEFAULTS.BACKOFF_TYPE, delay: SUPPORT_QUEUE_DEFAULTS.RETRY_DELAY_MS },
      removeOnComplete: true,
      removeOnFail: true,
    },
  },

  support: {
    get appealTokenSecret(): string | undefined {
      return process.env.SUPPORT_APPEAL_TOKEN_SECRET || process.env.JWT_ACCESS_SECRET;
    },
    get appealTokenTtlSeconds(): number {
      return readPositiveInteger(
        process.env.SUPPORT_APPEAL_TOKEN_TTL_SECONDS,
        SUPPORT_API_DEFAULTS.APPEAL_TOKEN_TTL_SECONDS,
      );
    },
    get appealOtpTtlSeconds(): number {
      return readPositiveInteger(
        process.env.SUPPORT_APPEAL_OTP_TTL_SECONDS,
        SUPPORT_API_DEFAULTS.APPEAL_OTP_TTL_SECONDS,
      );
    },
    get appealRateLimitWindowSeconds(): number {
      return readPositiveInteger(
        process.env.SUPPORT_APPEAL_RATE_LIMIT_WINDOW_SECONDS,
        SUPPORT_API_DEFAULTS.APPEAL_RATE_LIMIT_WINDOW_SECONDS,
      );
    },
    get appealRateLimitMaxRequests(): number {
      return readPositiveInteger(
        process.env.SUPPORT_APPEAL_RATE_LIMIT_MAX_REQUESTS,
        SUPPORT_API_DEFAULTS.APPEAL_RATE_LIMIT_MAX_REQUESTS,
      );
    },
    get attachmentScanMode(): 'magic_bytes' | 'clamav' {
      return process.env.SUPPORT_ATTACHMENT_SCAN_MODE?.trim().toLowerCase() ===
        SUPPORT_API_DEFAULTS.ATTACHMENT_SCAN_MODE_CLAMAV
        ? SUPPORT_API_DEFAULTS.ATTACHMENT_SCAN_MODE_CLAMAV
        : SUPPORT_API_DEFAULTS.ATTACHMENT_SCAN_MODE_DEFAULT;
    },
    get clamavHost(): string {
      return process.env.SUPPORT_CLAMAV_HOST?.trim() || SUPPORT_API_DEFAULTS.CLAMAV_DEFAULT_HOST;
    },
    get clamavPort(): number {
      return readPositiveInteger(process.env.SUPPORT_CLAMAV_PORT, SUPPORT_API_DEFAULTS.CLAMAV_DEFAULT_PORT);
    },
    get clamavTimeoutMs(): number {
      return readPositiveInteger(process.env.SUPPORT_CLAMAV_TIMEOUT_MS, SUPPORT_API_DEFAULTS.CLAMAV_DEFAULT_TIMEOUT_MS);
    },
  },

  chat: {
    get rateLimitWindowSeconds(): number {
      return readPositiveInteger(
        process.env.CHAT_RATE_LIMIT_WINDOW_SECONDS,
        CHAT_CONFIG_DEFAULTS.RATE_LIMIT_WINDOW_SECONDS,
      );
    },
    get rateLimitMaxMessages(): number {
      return readPositiveInteger(
        process.env.CHAT_RATE_LIMIT_MAX_MESSAGES,
        CHAT_CONFIG_DEFAULTS.RATE_LIMIT_MAX_MESSAGES,
      );
    },
    get presenceTtlSeconds(): number {
      return readPositiveInteger(process.env.CHAT_PRESENCE_TTL_SECONDS, CHAT_CONFIG_DEFAULTS.PRESENCE_TTL_SECONDS);
    },
    get imagePresignTtlSeconds(): number {
      return readPositiveInteger(
        process.env.CHAT_IMAGE_PRESIGN_TTL_SECONDS,
        CHAT_CONFIG_DEFAULTS.IMAGE_PRESIGN_TTL_SECONDS,
      );
    },
    get viewOncePresignTtlSeconds(): number {
      return readPositiveInteger(
        process.env.CHAT_VIEW_ONCE_PRESIGN_TTL_SECONDS,
        CHAT_CONFIG_DEFAULTS.VIEW_ONCE_PRESIGN_TTL_SECONDS,
      );
    },
    get maxImageBytes(): number {
      return readPositiveInteger(process.env.CHAT_MAX_IMAGE_BYTES, CHAT_CONFIG_DEFAULTS.MAX_IMAGE_BYTES);
    },
    get callRingTimeoutSeconds(): number {
      return readPositiveInteger(
        process.env.CHAT_CALL_RING_TIMEOUT_SECONDS,
        CHAT_CONFIG_DEFAULTS.CALL_RING_TIMEOUT_SECONDS,
      );
    },
    get webrtcStunUrls(): string[] {
      const raw = process.env.WEBRTC_STUN_URLS;
      if (!raw) return [...CHAT_CONFIG_DEFAULTS.DEFAULT_STUN_URLS];
      const parsed = raw
        .split(',')
        .map((url) => url.trim())
        .filter((url) => url.length > 0);
      return parsed.length > 0 ? parsed : [...CHAT_CONFIG_DEFAULTS.DEFAULT_STUN_URLS];
    },
    get webrtcTurnUrl(): string | undefined {
      return readOptionalTrimmedString(process.env.WEBRTC_TURN_URL);
    },
    get webrtcTurnUsername(): string | undefined {
      return readOptionalTrimmedString(process.env.WEBRTC_TURN_USERNAME);
    },
    get webrtcTurnCredential(): string | undefined {
      return readOptionalTrimmedString(process.env.WEBRTC_TURN_CREDENTIAL);
    },
  },

  // Email / SMTP
  smtp: {
    get host(): string | undefined {
      return process.env.SMTP_HOST;
    },
    get port(): number {
      return parseInt(process.env.SMTP_PORT || '587', 10);
    },
    get secure(): boolean {
      return process.env.SMTP_SECURE === 'true';
    },
    get user(): string | undefined {
      return process.env.SMTP_USER;
    },
    get pass(): string | undefined {
      return process.env.SMTP_PASS;
    },
    get from(): string {
      return process.env.SMTP_FROM || 'noreply@merge.com';
    },
  },

  // App & Server
  app: {
    get url(): string {
      return process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:5173';
    },
    get frontendUrl(): string {
      return process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:5173';
    },
    get name(): string {
      return process.env.APP_NAME || 'MERGE';
    },
    get port(): number {
      return Number(process.env.PORT) || 3110;
    },
    get isProduction(): boolean {
      return process.env.NODE_ENV === 'production';
    },
    get cookieMaxAge(): number {
      return Number(process.env.REFRESH_TOKEN_MAX_AGE) || 7 * 24 * 60 * 60 * 1000;
    },
  },

  // JWT Security
  jwt: {
    get accessSecret(): string | undefined {
      return process.env.JWT_ACCESS_SECRET;
    },
    get refreshSecret(): string | undefined {
      return process.env.JWT_REFRESH_SECRET;
    },
    get accessExpiration(): string {
      return process.env.JWT_ACCESS_EXPIRATION || '15m';
    },
    get refreshExpiration(): string {
      return process.env.JWT_REFRESH_EXPIRATION || '7d';
    },
    get refreshExpirationSeconds(): number {
      return parseInt(process.env.JWT_REFRESH_EXPIRATION_SECONDS || '604800', 10);
    },
  },

  // Admin Management & Seeder
  admin: {
    get inviteTtlSeconds(): number {
      return parseInt(process.env.ADMIN_INVITE_TTL_SECONDS || '86400', 10);
    },
    get seederEmail(): string | undefined {
      return process.env.INIT_SUPER_ADMIN_EMAIL;
    },
    get seederPassword(): string | undefined {
      return process.env.INIT_SUPER_ADMIN_PASSWORD;
    },
    get seederName(): string {
      return process.env.INIT_SUPER_ADMIN_NAME || 'MERGE System Admin';
    },
  },

  // Discovery
  discovery: {
    get passTtlSeconds(): number {
      return parseInt(process.env.DISCOVERY_PASS_TTL_SECONDS || '900', 10);
    },
  },

  // AWS & Object Storage
  aws: {
    get region(): string | undefined {
      return process.env.AWS_REGION;
    },
    get accessKeyId(): string | undefined {
      return process.env.AWS_ACCESS_KEY_ID;
    },
    get secretAccessKey(): string | undefined {
      return process.env.AWS_SECRET_ACCESS_KEY;
    },
    get bucketName(): string | undefined {
      return process.env.AWS_S3_BUCKET_NAME;
    },
  },

  // Google OAuth
  google: {
    get clientId(): string | undefined {
      return process.env.GOOGLE_CLIENT_ID;
    },
  },

  // AI & OpenRouter
  ai: {
    get baseUrl(): string {
      return process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';
    },
    get apiKey(): string | undefined {
      return process.env.OPENROUTER_API_KEY;
    },
    get chatModel(): string {
      return process.env.OPENROUTER_CHAT_MODEL || 'openrouter/free';
    },
    get bioModel(): string {
      return process.env.OPENROUTER_BIO_MODEL || process.env.OPENROUTER_CHAT_MODEL || 'openrouter/free';
    },
    get embeddingModel(): string {
      return process.env.OPENROUTER_EMBEDDING_MODEL || 'openai/text-embedding-3-small';
    },
    get chatTemperature(): number {
      return Number(process.env.OPENROUTER_CHAT_TEMPERATURE) || 0.7;
    },
    get summaryTemperature(): number {
      return Number(process.env.OPENROUTER_SUMMARY_TEMPERATURE) || 0.5;
    },
    get bioTemperature(): number {
      return Number(process.env.OPENROUTER_BIO_TEMPERATURE) || 0.7;
    },
    get lumenModel(): string {
      return (
        readOptionalTrimmedString(process.env.OPENROUTER_LUMEN_MODEL) ||
        readOptionalTrimmedString(process.env.OPENROUTER_CHAT_MODEL) ||
        AI_CONFIG_DEFAULTS.OPENROUTER_MODEL
      );
    },
    get lumenTemperature(): number {
      return readNonNegativeNumber(process.env.OPENROUTER_LUMEN_TEMPERATURE, AI_CONFIG_DEFAULTS.LUMEN_TEMPERATURE);
    },
    get lumenTimeoutMs(): number {
      return readPositiveInteger(
        process.env.OPENROUTER_LUMEN_TIMEOUT_MS,
        AI_CONFIG_DEFAULTS.OPENROUTER_LUMEN_TIMEOUT_MS,
      );
    },
  },

  // Google Gemini AI
  gemini: {
    get apiKey(): string | undefined {
      return process.env.GEMINI_API_KEY;
    },
    get model(): string {
      return process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    },
    get personaTemperature(): number {
      return Number(process.env.GEMINI_PERSONA_TEMPERATURE) || 0.7;
    },
    get coachTemperature(): number {
      return Number(process.env.GEMINI_COACH_TEMPERATURE) || 0.3;
    },
    get supportDecisionModel(): string {
      return process.env.GEMINI_SUPPORT_DECISION_MODEL || 'gemini-decision-1';
    },
    get supportFallbackModel(): string {
      return process.env.GEMINI_SUPPORT_FALLBACK_MODEL || process.env.GEMINI_MODEL || 'gemini-3.8-flash';
    },
    get supportClassifierTimeoutMs(): number {
      return Number(process.env.GEMINI_SUPPORT_TIMEOUT_MS) || 8000;
    },
    get supportClassifierConfidenceThreshold(): number {
      const parsed = Number(process.env.SUPPORT_CLASSIFIER_CONFIDENCE_THRESHOLD);
      return Number.isFinite(parsed) && parsed > 0 && parsed <= 1 ? parsed : 0.7;
    },
    get supportClassifierSafetyThreshold(): number {
      const parsed = Number(process.env.SUPPORT_CLASSIFIER_SAFETY_THRESHOLD);
      return Number.isFinite(parsed) && parsed > 0 && parsed <= 1 ? parsed : 0.65;
    },
    get lumenModel(): string {
      return (
        readOptionalTrimmedString(process.env.GEMINI_LUMEN_MODEL) ||
        readOptionalTrimmedString(process.env.GEMINI_MODEL) ||
        AI_CONFIG_DEFAULTS.GEMINI_MODEL
      );
    },
    get lumenTimeoutMs(): number {
      return readPositiveInteger(process.env.GEMINI_LUMEN_TIMEOUT_MS, AI_CONFIG_DEFAULTS.LUMEN_TIMEOUT_MS);
    },
    get lumenTemperature(): number {
      return readNonNegativeNumber(process.env.GEMINI_LUMEN_TEMPERATURE, AI_CONFIG_DEFAULTS.LUMEN_TEMPERATURE);
    },
  },

  // Razorpay Payment Gateway
  razorpay: {
    get keyId(): string {
      return process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder';
    },
    get keySecret(): string {
      return process.env.RAZORPAY_KEY_SECRET || 'placeholder_secret';
    },
    get webhookSecret(): string | undefined {
      return process.env.RAZORPAY_WEBHOOK_SECRET;
    },
    get isTestMode(): boolean {
      return this.keyId.startsWith('rzp_test_');
    },
  },

  // Biometric & External Services
  services: {
    get mlServiceUrl(): string {
      return readOptionalTrimmedString(process.env.ML_SERVICE_URL) ?? BIOMETRIC_SERVICE_DEFAULTS.DEFAULT_ML_SERVICE_URL;
    },
    get mlServiceBaseUrl(): string {
      const configured = readOptionalTrimmedString(process.env.ML_SERVICE_URL);
      if (!configured) {
        return BIOMETRIC_SERVICE_DEFAULTS.DEFAULT_ML_SERVICE_BASE_URL;
      }
      return configured.replace(/\/extract-embedding\/?$/, '').replace(/\/+$/, '');
    },
    get mlServiceSecret(): string | undefined {
      return readOptionalTrimmedString(process.env.ML_SERVICE_SECRET);
    },
    get mlServiceTimeoutMs(): number {
      return readPositiveInteger(process.env.ML_SERVICE_TIMEOUT_MS, BIOMETRIC_SERVICE_DEFAULTS.DEFAULT_TIMEOUT_MS);
    },
    get kycPepper(): string | undefined {
      return process.env.KYC_HASH_PEPPER;
    },
    get aadhaarCertDir(): string {
      const configuredDir =
        readOptionalTrimmedString(process.env.AADHAAR_CERT_DIR) ?? AADHAAR_PKI_CONFIG_DEFAULTS.DEFAULT_CERT_DIR;
      return path.isAbsolute(configuredDir) ? configuredDir : path.resolve(process.cwd(), configuredDir);
    },
    get aadhaarRootCertPath(): string {
      const configuredPath =
        readOptionalTrimmedString(process.env.AADHAAR_ROOT_CERT_PATH) ??
        AADHAAR_PKI_CONFIG_DEFAULTS.DEFAULT_ROOT_CERT_PATH;
      return path.isAbsolute(configuredPath) ? configuredPath : path.resolve(process.cwd(), configuredPath);
    },
  },

  // Knowledge Chat (RAG - LangChain.js + Gemini Embeddings + Atlas Vector Search + OpenRouter)
  knowledgeChat: {
    get awsRegion(): string {
      return readOptionalTrimmedString(process.env.AWS_REGION) ?? KNOWLEDGE_CHAT_CONFIG_DEFAULTS.AWS_REGION;
    },
    get s3Bucket(): string {
      return (
        readOptionalTrimmedString(process.env.KNOWLEDGE_S3_BUCKET) ??
        readOptionalTrimmedString(process.env.AWS_S3_BUCKET) ??
        ''
      );
    },
    get catalogS3Key(): string {
      return (
        readOptionalTrimmedString(process.env.KNOWLEDGE_CATALOG_S3_KEY) ?? KNOWLEDGE_CHAT_CONFIG_DEFAULTS.CATALOG_S3_KEY
      );
    },
    get memberChunksCollection(): string {
      return (
        readOptionalTrimmedString(process.env.KNOWLEDGE_MEMBER_CHUNKS_COLLECTION) ??
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.MEMBER_CHUNKS_COLLECTION
      );
    },
    get adminChunksCollection(): string {
      return (
        readOptionalTrimmedString(process.env.KNOWLEDGE_ADMIN_CHUNKS_COLLECTION) ??
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.ADMIN_CHUNKS_COLLECTION
      );
    },
    get qdrantUrl(): string {
      return readOptionalTrimmedString(process.env.QDRANT_URL) ?? '';
    },
    get qdrantCredentialRef(): string {
      return (
        readOptionalTrimmedString(process.env.KNOWLEDGE_QDRANT_CREDENTIAL_REF) ??
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.QDRANT_CREDENTIAL_REF
      );
    },
    get memberChatFlag(): boolean {
      return readOptionalTrimmedString(process.env.KNOWLEDGE_MEMBER_CHAT_ENABLED)?.toLowerCase() === 'true';
    },
    get adminChatFlag(): boolean {
      return readOptionalTrimmedString(process.env.KNOWLEDGE_ADMIN_CHAT_ENABLED)?.toLowerCase() === 'true';
    },
    get maxQuestionChars(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_MAX_QUESTION_CHARS,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.MAX_QUESTION_CHARS,
      );
    },
    get maxRetrievedChunks(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_MAX_RETRIEVED_CHUNKS,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.MAX_RETRIEVED_CHUNKS,
      );
    },
    get retrievalCandidateLimit(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_RETRIEVAL_CANDIDATE_LIMIT,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RETRIEVAL_CANDIDATE_LIMIT,
      );
    },
    get rrfK(): number {
      return readPositiveInteger(process.env.KNOWLEDGE_RRF_K, KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RRF_K);
    },
    get maxContextTokens(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_MAX_CONTEXT_TOKENS,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.MAX_CONTEXT_TOKENS,
      );
    },
    get maxOutputTokens(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_MAX_OUTPUT_TOKENS,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.MAX_OUTPUT_TOKENS,
      );
    },
    get maxConcurrentPerSession(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_MAX_CONCURRENT_PER_SESSION,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.MAX_CONCURRENT_PER_SESSION,
      );
    },
    get requestDeadlineMs(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_REQUEST_DEADLINE_MS,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.REQUEST_DEADLINE_MS,
      );
    },
    get maxUploadBytes(): number {
      return readPositiveInteger(
        process.env.KNOWLEDGE_MAX_UPLOAD_BYTES,
        KNOWLEDGE_CHAT_CONFIG_DEFAULTS.MAX_UPLOAD_BYTES,
      );
    },
    embedding: {
      get integrationMode(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_EMBEDDING_MODE) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_INTEGRATION_MODE
        );
      },
      get provider(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_EMBEDDING_PROVIDER) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_PROVIDER
        );
      },
      get endpoint(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_EMBEDDING_ENDPOINT) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_ENDPOINT
        );
      },
      get model(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_EMBEDDING_MODEL) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_MODEL
        );
      },
      get credentialRef(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_EMBEDDING_CREDENTIAL_REF) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_CREDENTIAL_REF
        );
      },
      get dimension(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_EMBEDDING_DIMENSION,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_DIMENSION,
        );
      },
      get timeoutMs(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_EMBEDDING_TIMEOUT_MS,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_TIMEOUT_MS,
        );
      },
      get freeRpm(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_EMBEDDING_FREE_RPM,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_FREE_RPM,
        );
      },
      get freeRpd(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_EMBEDDING_FREE_RPD,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_FREE_RPD,
        );
      },
      get dataHandlingPermitted(): boolean {
        return readOptionalTrimmedString(process.env.KNOWLEDGE_EMBEDDING_DATA_PERMITTED)?.toLowerCase() !== 'false';
      },
      get paidFallbackEnabled(): boolean {
        return readOptionalTrimmedString(process.env.KNOWLEDGE_EMBEDDING_PAID_FALLBACK)?.toLowerCase() === 'true';
      },
    },
    generation: {
      get integrationMode(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_GENERATION_MODE) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_INTEGRATION_MODE
        );
      },
      get provider(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_GENERATION_PROVIDER) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_PROVIDER
        );
      },
      get endpoint(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_GENERATION_ENDPOINT) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_ENDPOINT
        );
      },
      get model(): string {
        return readOptionalTrimmedString(process.env.KNOWLEDGE_GENERATION_MODEL) ?? '';
      },
      get credentialRef(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_GENERATION_CREDENTIAL_REF) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_CREDENTIAL_REF
        );
      },
      get timeoutMs(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_GENERATION_TIMEOUT_MS,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_TIMEOUT_MS,
        );
      },
      get freeRpm(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_GENERATION_FREE_RPM,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_FREE_RPM,
        );
      },
      get freeRpd(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_GENERATION_FREE_RPD,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_FREE_RPD,
        );
      },
      get dataHandlingPermitted(): boolean {
        return readOptionalTrimmedString(process.env.KNOWLEDGE_GENERATION_DATA_PERMITTED)?.toLowerCase() !== 'false';
      },
      get paidFallbackEnabled(): boolean {
        return readOptionalTrimmedString(process.env.KNOWLEDGE_GENERATION_PAID_FALLBACK)?.toLowerCase() === 'true';
      },
    },
    reranker: {
      get enabled(): boolean {
        return readOptionalTrimmedString(process.env.KNOWLEDGE_RERANKER_ENABLED)?.toLowerCase() === 'true';
      },
      get provider(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_RERANKER_PROVIDER) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RERANKER_PROVIDER
        );
      },
      get endpoint(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_RERANKER_ENDPOINT) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RERANKER_ENDPOINT
        );
      },
      get model(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_RERANKER_MODEL) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RERANKER_MODEL
        );
      },
      get credentialRef(): string {
        return (
          readOptionalTrimmedString(process.env.KNOWLEDGE_RERANKER_CREDENTIAL_REF) ??
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RERANKER_CREDENTIAL_REF
        );
      },
      get timeoutMs(): number {
        return readPositiveInteger(
          process.env.KNOWLEDGE_RERANKER_TIMEOUT_MS,
          KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RERANKER_TIMEOUT_MS,
        );
      },
    },
    resolveCredential(credentialRef: string): string {
      const normalized = readOptionalTrimmedString(credentialRef);
      if (!normalized) return '';
      return readOptionalTrimmedString(process.env[normalized]) ?? '';
    },
  },
} as const;
