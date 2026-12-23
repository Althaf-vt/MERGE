import { Injectable } from '@nestjs/common';
import {
  IKnowledgeChatRuntimeConfigPort,
  KnowledgeChatRuntimeSettings,
} from '../../application/interfaces/knowledge-chat-runtime-config.interface';
import { loadKnowledgeChatConfig } from '../config/knowledge-chat.config';

@Injectable()
export class KnowledgeChatRuntimeConfigAdapter implements IKnowledgeChatRuntimeConfigPort {
  getSettings(): KnowledgeChatRuntimeSettings {
    const config = loadKnowledgeChatConfig();
    return {
      memberChatEnabled: config.memberChatEnabled,
      adminChatEnabled: config.adminChatEnabled,
      maxQuestionChars: config.maxQuestionChars,
      maxRetrievedChunks: config.maxRetrievedChunks,
      retrievalCandidateLimit: config.retrievalCandidateLimit,
      maxOutputTokens: config.maxOutputTokens,
      maxConcurrentPerSession: config.maxConcurrentPerSession,
      embeddingQuota: config.embedding.freeQuota,
      generationQuota: config.generation.freeQuota,
    };
  }
}
