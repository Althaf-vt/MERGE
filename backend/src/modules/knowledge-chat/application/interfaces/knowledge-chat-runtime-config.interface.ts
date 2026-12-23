export const KNOWLEDGE_CHAT_RUNTIME_CONFIG_PORT = 'KNOWLEDGE_CHAT_RUNTIME_CONFIG_PORT';

export interface KnowledgeChatQuotaSettings {
  readonly requestsPerMinute: number;
  readonly requestsPerDay: number;
}

export interface KnowledgeChatRuntimeSettings {
  readonly memberChatEnabled: boolean;
  readonly adminChatEnabled: boolean;
  readonly maxQuestionChars: number;
  readonly maxRetrievedChunks: number;
  readonly retrievalCandidateLimit: number;
  readonly maxOutputTokens: number;
  readonly maxConcurrentPerSession: number;
  readonly embeddingQuota: KnowledgeChatQuotaSettings;
  readonly generationQuota: KnowledgeChatQuotaSettings;
}

export interface IKnowledgeChatRuntimeConfigPort {
  getSettings(): KnowledgeChatRuntimeSettings;
}
