import { ChatMessage } from '../entities/chat-message.entity';
import {
  ChatMessagePage,
  ChatMessagePageQuery,
  MarkConversationReadResult,
  MarkMessagesDeliveredResult,
} from '../interfaces/chat-message.types';

export const CHAT_MESSAGE_REPOSITORY = 'CHAT_MESSAGE_REPOSITORY';

export interface IChatMessageRepository {
  create(message: ChatMessage): Promise<ChatMessage>;
  findById(id: string): Promise<ChatMessage | null>;
  findByClientMessageId(conversationId: string, senderId: string, clientMessageId: string): Promise<ChatMessage | null>;
  findPaginatedByConversation(query: ChatMessagePageQuery): Promise<ChatMessagePage<ChatMessage>>;
  markDeliveredByIds(
    recipientId: string,
    messageIds: string[],
    deliveredAt?: Date,
  ): Promise<MarkMessagesDeliveredResult>;
  markAllPendingAsDeliveredForRecipient(recipientId: string, deliveredAt?: Date): Promise<MarkMessagesDeliveredResult>;
  markConversationMessagesRead(
    conversationId: string,
    recipientId: string,
    readAt?: Date,
  ): Promise<MarkConversationReadResult>;
  consumeViewOnceAtomically(messageId: string, recipientId: string, consumedAt?: Date): Promise<ChatMessage | null>;
  countMessagesInRange(startDate: Date, endDate: Date): Promise<number>;
}
