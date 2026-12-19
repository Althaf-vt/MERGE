import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';

export interface KnowledgeChatConfig {
  readonly awsRegion: string;
  readonly s3Bucket: string;
  readonly catalogS3Key: string;
  readonly memberKnowledgeBaseId: string;
  readonly memberDataSourceId: string;
  readonly adminKnowledgeBaseId: string;
  readonly adminDataSourceId: string;
  readonly generationModelId: string;
  readonly guardrailId: string;
  readonly guardrailVersion: string;
  readonly memberChatEnabled: boolean;
  readonly adminChatEnabled: boolean;
  readonly maxQuestionChars: number;
  readonly maxChunksPerKb: number;
  readonly maxContextTokens: number;
  readonly maxOutputTokens: number;
  readonly maxConcurrentPerSession: number;
  readonly requestDeadlineMs: number;
  readonly maxUploadBytes: number;
}

export function loadKnowledgeChatConfig(): KnowledgeChatConfig {
  const cfg = EnvConfig.knowledgeChat;
  const baseConfigured = Boolean(cfg.s3Bucket && cfg.generationModelId && cfg.guardrailId && cfg.guardrailVersion);

  return {
    awsRegion: cfg.awsRegion,
    s3Bucket: cfg.s3Bucket,
    catalogS3Key: cfg.catalogS3Key,
    memberKnowledgeBaseId: cfg.memberKnowledgeBaseId,
    memberDataSourceId: cfg.memberDataSourceId,
    adminKnowledgeBaseId: cfg.adminKnowledgeBaseId,
    adminDataSourceId: cfg.adminDataSourceId,
    generationModelId: cfg.generationModelId,
    guardrailId: cfg.guardrailId,
    guardrailVersion: cfg.guardrailVersion,
    memberChatEnabled: cfg.memberChatFlag && baseConfigured && Boolean(cfg.memberKnowledgeBaseId),
    adminChatEnabled: cfg.adminChatFlag && baseConfigured && Boolean(cfg.adminKnowledgeBaseId),
    maxQuestionChars: cfg.maxQuestionChars,
    maxChunksPerKb: cfg.maxChunksPerKb,
    maxContextTokens: cfg.maxContextTokens,
    maxOutputTokens: cfg.maxOutputTokens,
    maxConcurrentPerSession: cfg.maxConcurrentPerSession,
    requestDeadlineMs: cfg.requestDeadlineMs,
    maxUploadBytes: cfg.maxUploadBytes,
  };
}
