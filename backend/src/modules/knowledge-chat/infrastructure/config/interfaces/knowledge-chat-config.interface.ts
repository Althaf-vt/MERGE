export type ProviderIntegrationMode = 'native' | 'openai-compatible';

export interface ProviderFreeQuota {
  readonly requestsPerMinute: number;
  readonly requestsPerDay: number;
}

export interface KnowledgeEmbeddingConfig {
  readonly integrationMode: ProviderIntegrationMode;
  readonly provider: string;
  readonly endpoint: string;
  readonly model: string;
  readonly credentialRef: string;
  readonly apiKey: string;
  readonly dimension: number;
  readonly documentTaskType: string;
  readonly queryTaskType: string;
  readonly normalizeVector: boolean;
  readonly timeoutMs: number;
  readonly freeQuota: ProviderFreeQuota;
  readonly dataHandlingPermitted: boolean;
  readonly paidFallbackEnabled: boolean;
  readonly isValid: boolean;
}

export interface KnowledgeGenerationConfig {
  readonly integrationMode: ProviderIntegrationMode;
  readonly provider: string;
  readonly endpoint: string;
  readonly model: string;
  readonly credentialRef: string;
  readonly apiKey: string;
  readonly timeoutMs: number;
  readonly freeQuota: ProviderFreeQuota;
  readonly dataHandlingPermitted: boolean;
  readonly paidFallbackEnabled: boolean;
  readonly isValid: boolean;
}

export interface KnowledgeRerankerConfig {
  readonly enabled: boolean;
  readonly provider: string;
  readonly endpoint: string;
  readonly model: string;
  readonly credentialRef: string;
  readonly apiKey: string;
  readonly timeoutMs: number;
  readonly isValid: boolean;
}

export interface KnowledgeChatConfig {
  readonly awsRegion: string;
  readonly s3Bucket: string;
  readonly catalogS3Key: string;
  readonly qdrantUrl: string;
  readonly qdrantApiKey: string;
  readonly memberChunksCollection: string;
  readonly adminChunksCollection: string;
  readonly embedding: KnowledgeEmbeddingConfig;
  readonly generation: KnowledgeGenerationConfig;
  readonly reranker: KnowledgeRerankerConfig;
  readonly ingestionEnabled: boolean;
  readonly memberChatEnabled: boolean;
  readonly adminChatEnabled: boolean;
  readonly maxQuestionChars: number;
  readonly maxRetrievedChunks: number;
  readonly retrievalCandidateLimit: number;
  readonly rrfK: number;
  readonly maxContextTokens: number;
  readonly maxOutputTokens: number;
  readonly maxConcurrentPerSession: number;
  readonly requestDeadlineMs: number;
  readonly maxUploadBytes: number;
}
