import {
  KnowledgeChatThread,
  KnowledgeChatThreadMessage,
  KnowledgeChatThreadSummary,
} from '../../domain/interfaces/knowledge-chat-thread.types';
import {
  KnowledgeChatThreadDetailDto,
  KnowledgeChatThreadMessageDto,
  KnowledgeChatThreadSummaryDto,
} from '../dtos/knowledge-chat-thread.dto';
import { KnowledgeAskMapper } from './knowledge-ask.mapper';

export class KnowledgeChatThreadMapper {
  public static toSummaryDto(summary: KnowledgeChatThreadSummary): KnowledgeChatThreadSummaryDto {
    return {
      id: summary.id,
      title: summary.title,
      lastMessagePreview: summary.lastMessagePreview,
      messageCount: summary.messageCount,
      lastActivityAt: summary.lastActivityAt.toISOString(),
      expiresAt: summary.expiresAt.toISOString(),
      createdAt: summary.createdAt.toISOString(),
      updatedAt: summary.updatedAt.toISOString(),
    };
  }

  public static toSummaryDtoList(summaries: readonly KnowledgeChatThreadSummary[]): KnowledgeChatThreadSummaryDto[] {
    return summaries.map((summary) => KnowledgeChatThreadMapper.toSummaryDto(summary));
  }

  public static toDetailDto(thread: KnowledgeChatThread): KnowledgeChatThreadDetailDto {
    return {
      id: thread.id,
      title: thread.title,
      lastMessagePreview: thread.lastMessagePreview,
      messageCount: thread.messageCount,
      messages: thread.messages.map((message) => KnowledgeChatThreadMapper._toMessageDto(message)),
      lastActivityAt: thread.lastActivityAt.toISOString(),
      expiresAt: thread.expiresAt.toISOString(),
      createdAt: thread.createdAt.toISOString(),
      updatedAt: thread.updatedAt.toISOString(),
    };
  }

  private static _toMessageDto(message: KnowledgeChatThreadMessage): KnowledgeChatThreadMessageDto {
    return {
      messageId: message.messageId,
      role: message.role,
      content: message.content,
      ...(message.outcome ? { outcome: message.outcome } : {}),
      ...(message.citations ? { citations: message.citations } : {}),
      ...(message.navigation ? { navigation: KnowledgeAskMapper.toNavigationDtoList(message.navigation) } : {}),
      createdAt: message.createdAt.toISOString(),
    };
  }
}
