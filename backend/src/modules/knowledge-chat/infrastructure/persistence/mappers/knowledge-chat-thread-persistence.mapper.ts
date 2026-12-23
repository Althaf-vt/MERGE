import { CreateKnowledgeChatThreadInput } from '../../../domain/interfaces/knowledge-chat-thread-repository.interface';
import {
  KnowledgeChatPrincipalType,
  KnowledgeChatThread,
  KnowledgeChatThreadMessage,
  KnowledgeChatThreadSummary,
} from '../../../domain/interfaces/knowledge-chat-thread.types';
import { KnowledgeChatThreadDocument } from '../interfaces/knowledge-chat-thread-persistence.types';

export class KnowledgeChatThreadPersistenceMapper {
  public static toDomain(doc: KnowledgeChatThreadDocument): KnowledgeChatThread {
    return {
      id: doc._id.toString(),
      principalType: doc.principalType as KnowledgeChatPrincipalType,
      principalId: doc.principalId,
      scopeHash: doc.scopeHash,
      title: doc.title,
      lastMessagePreview: doc.lastMessagePreview,
      messageCount: doc.messageCount,
      messages: (doc.messages ?? []).map((message) => KnowledgeChatThreadPersistenceMapper._mapMessage(message)),
      lastActivityAt: doc.lastActivityAt,
      expiresAt: doc.expiresAt,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }

  public static toSummary(doc: KnowledgeChatThreadDocument): KnowledgeChatThreadSummary {
    return {
      id: doc._id.toString(),
      title: doc.title,
      lastMessagePreview: doc.lastMessagePreview,
      messageCount: doc.messageCount,
      lastActivityAt: doc.lastActivityAt,
      expiresAt: doc.expiresAt,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }

  public static toSummaryList(docs: readonly KnowledgeChatThreadDocument[]): KnowledgeChatThreadSummary[] {
    return docs.map((doc) => KnowledgeChatThreadPersistenceMapper.toSummary(doc));
  }

  public static toPersistence(input: CreateKnowledgeChatThreadInput): Record<string, unknown> {
    return {
      principalType: input.principalType,
      principalId: input.principalId,
      scopeHash: input.scopeHash,
      title: input.title,
      lastMessagePreview: input.lastMessagePreview,
      messageCount: input.messages.length,
      messages: [...input.messages],
      lastActivityAt: input.lastActivityAt,
      expiresAt: input.expiresAt,
    };
  }

  private static _mapMessage(raw: KnowledgeChatThreadMessage): KnowledgeChatThreadMessage {
    return {
      messageId: raw.messageId,
      role: raw.role,
      content: raw.content,
      ...(raw.outcome ? { outcome: raw.outcome } : {}),
      ...(raw.citations ? { citations: [...raw.citations] } : {}),
      ...(raw.navigation ? { navigation: [...raw.navigation] } : {}),
      createdAt: raw.createdAt instanceof Date ? raw.createdAt : new Date(raw.createdAt),
    };
  }
}
