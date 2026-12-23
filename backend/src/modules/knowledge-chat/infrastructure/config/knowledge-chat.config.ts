import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  KNOWLEDGE_CHAT_ALLOWED_EMBEDDING_DIMENSIONS,
  KNOWLEDGE_CHAT_APPROVED_PROVIDERS,
  KNOWLEDGE_CHAT_CONFIG_DEFAULTS,
  KNOWLEDGE_CHAT_INTEGRATION_MODES,
} from '../../../../shared/infrastructure/constants/knowledge-chat-config.constant';
import { KnowledgeChatConfig } from './interfaces/knowledge-chat-config.interface';

function isApprovedEmbeddingConfig(
  mode: string,
  provider: string,
  endpoint: string,
  model: string,
  dimension: number,
  apiKey: string,
  dataHandlingPermitted: boolean,
  paidFallbackEnabled: boolean,
): boolean {
  if (paidFallbackEnabled || !dataHandlingPermitted || !apiKey) return false;
  if (!KNOWLEDGE_CHAT_ALLOWED_EMBEDDING_DIMENSIONS.includes(dimension)) return false;
  if (provider !== KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_PROVIDER) return false;
  const spec = KNOWLEDGE_CHAT_APPROVED_PROVIDERS.EMBEDDING.gemini;
  return spec.modes.includes(mode) && spec.endpoints.includes(endpoint) && spec.freeModels.includes(model);
}

function isApprovedGenerationConfig(
  mode: string,
  provider: string,
  endpoint: string,
  model: string,
  apiKey: string,
  dataHandlingPermitted: boolean,
  paidFallbackEnabled: boolean,
): boolean {
  if (paidFallbackEnabled || !dataHandlingPermitted || !apiKey || !model) return false;
  if (provider !== KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_PROVIDER) return false;
  const spec = KNOWLEDGE_CHAT_APPROVED_PROVIDERS.GENERATION.openrouter;
  const isFreeRoute =
    model.endsWith(KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_FREE_MODEL_SUFFIX) ||
    model === KNOWLEDGE_CHAT_CONFIG_DEFAULTS.GENERATION_FREE_ROUTER_MODEL;
  return spec.modes.includes(mode) && spec.endpoints.includes(endpoint) && isFreeRoute;
}

function isApprovedRerankerConfig(
  enabled: boolean,
  provider: string,
  endpoint: string,
  model: string,
  apiKey: string,
): boolean {
  if (!enabled) return false;
  if (!apiKey || !model || provider !== KNOWLEDGE_CHAT_CONFIG_DEFAULTS.RERANKER_PROVIDER) return false;
  return KNOWLEDGE_CHAT_APPROVED_PROVIDERS.RERANKER.voyage.endpoints.includes(endpoint);
}

export function loadKnowledgeChatConfig(): KnowledgeChatConfig {
  const cfg = EnvConfig.knowledgeChat;
  const emb = cfg.embedding;
  const gen = cfg.generation;
  const rnk = cfg.reranker;

  const embeddingApiKey = cfg.resolveCredential(emb.credentialRef);
  const generationApiKey = cfg.resolveCredential(gen.credentialRef);
  const rerankerApiKey = cfg.resolveCredential(rnk.credentialRef);
  const qdrantApiKey = cfg.resolveCredential(cfg.qdrantCredentialRef);

  const embeddingValid = isApprovedEmbeddingConfig(
    emb.integrationMode,
    emb.provider,
    emb.endpoint,
    emb.model,
    emb.dimension,
    embeddingApiKey,
    emb.dataHandlingPermitted,
    emb.paidFallbackEnabled,
  );

  const generationValid = isApprovedGenerationConfig(
    gen.integrationMode,
    gen.provider,
    gen.endpoint,
    gen.model,
    generationApiKey,
    gen.dataHandlingPermitted,
    gen.paidFallbackEnabled,
  );

  const rerankerValid = isApprovedRerankerConfig(rnk.enabled, rnk.provider, rnk.endpoint, rnk.model, rerankerApiKey);

  const storageReady = Boolean(cfg.s3Bucket && cfg.catalogS3Key && cfg.qdrantUrl);
  const aiReady = storageReady && embeddingValid && generationValid;

  return {
    awsRegion: cfg.awsRegion,
    s3Bucket: cfg.s3Bucket,
    catalogS3Key: cfg.catalogS3Key,
    qdrantUrl: cfg.qdrantUrl,
    qdrantApiKey,
    memberChunksCollection: cfg.memberChunksCollection,
    adminChunksCollection: cfg.adminChunksCollection,
    embedding: {
      integrationMode:
        emb.integrationMode === KNOWLEDGE_CHAT_INTEGRATION_MODES.OPENAI_COMPATIBLE
          ? KNOWLEDGE_CHAT_INTEGRATION_MODES.OPENAI_COMPATIBLE
          : KNOWLEDGE_CHAT_INTEGRATION_MODES.NATIVE,
      provider: emb.provider,
      endpoint: emb.endpoint,
      model: emb.model,
      credentialRef: emb.credentialRef,
      apiKey: embeddingApiKey,
      dimension: emb.dimension,
      documentTaskType: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_DOCUMENT_TASK,
      queryTaskType: KNOWLEDGE_CHAT_CONFIG_DEFAULTS.EMBEDDING_QUERY_TASK,
      normalizeVector: true,
      timeoutMs: emb.timeoutMs,
      freeQuota: { requestsPerMinute: emb.freeRpm, requestsPerDay: emb.freeRpd },
      dataHandlingPermitted: emb.dataHandlingPermitted,
      paidFallbackEnabled: emb.paidFallbackEnabled,
      isValid: embeddingValid,
    },
    generation: {
      integrationMode:
        gen.integrationMode === KNOWLEDGE_CHAT_INTEGRATION_MODES.NATIVE
          ? KNOWLEDGE_CHAT_INTEGRATION_MODES.NATIVE
          : KNOWLEDGE_CHAT_INTEGRATION_MODES.OPENAI_COMPATIBLE,
      provider: gen.provider,
      endpoint: gen.endpoint,
      model: gen.model,
      credentialRef: gen.credentialRef,
      apiKey: generationApiKey,
      timeoutMs: gen.timeoutMs,
      freeQuota: { requestsPerMinute: gen.freeRpm, requestsPerDay: gen.freeRpd },
      dataHandlingPermitted: gen.dataHandlingPermitted,
      paidFallbackEnabled: gen.paidFallbackEnabled,
      isValid: generationValid,
    },
    reranker: {
      enabled: rnk.enabled,
      provider: rnk.provider,
      endpoint: rnk.endpoint,
      model: rnk.model,
      credentialRef: rnk.credentialRef,
      apiKey: rerankerApiKey,
      timeoutMs: rnk.timeoutMs,
      isValid: rerankerValid,
    },
    ingestionEnabled: storageReady && embeddingValid,
    memberChatEnabled: cfg.memberChatFlag && aiReady,
    adminChatEnabled: cfg.adminChatFlag && aiReady,
    maxQuestionChars: cfg.maxQuestionChars,
    maxRetrievedChunks: cfg.maxRetrievedChunks,
    retrievalCandidateLimit: cfg.retrievalCandidateLimit,
    rrfK: cfg.rrfK,
    maxContextTokens: cfg.maxContextTokens,
    maxOutputTokens: cfg.maxOutputTokens,
    maxConcurrentPerSession: cfg.maxConcurrentPerSession,
    requestDeadlineMs: cfg.requestDeadlineMs,
    maxUploadBytes: cfg.maxUploadBytes,
  };
}
