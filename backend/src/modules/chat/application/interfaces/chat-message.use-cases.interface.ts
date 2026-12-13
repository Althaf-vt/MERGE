import {
  ChatMessageResponseDto,
  GetConversationMessagesQueryDto,
  PaginatedChatMessagesDto,
  SendChatMessageDto,
} from '../dtos/chat-message.dto';

export const GET_CONVERSATION_MESSAGES_USE_CASE = 'GET_CONVERSATION_MESSAGES_USE_CASE';
export const SEND_CHAT_MESSAGE_USE_CASE = 'SEND_CHAT_MESSAGE_USE_CASE';
export const MARK_PENDING_MESSAGES_DELIVERED_USE_CASE = 'MARK_PENDING_MESSAGES_DELIVERED_USE_CASE';
export const MARK_MESSAGES_DELIVERED_USE_CASE = 'MARK_MESSAGES_DELIVERED_USE_CASE';
export const MARK_CONVERSATION_READ_USE_CASE = 'MARK_CONVERSATION_READ_USE_CASE';
export const CHAT_RATE_LIMIT_CONFIG = 'CHAT_RATE_LIMIT_CONFIG';

export interface ChatRateLimitConfig {
  readonly maxMessages: number;
  readonly windowSeconds: number;
}

export interface IGetConversationMessagesUseCase {
  execute(
    userId: string,
    conversationId: string,
    query: GetConversationMessagesQueryDto,
  ): Promise<PaginatedChatMessagesDto>;
}

export interface ISendChatMessageUseCase {
  execute(senderId: string, dto: SendChatMessageDto): Promise<ChatMessageResponseDto>;
}

export interface IMarkPendingMessagesDeliveredUseCase {
  execute(recipientId: string): Promise<void>;
}

export interface IMarkMessagesDeliveredUseCase {
  execute(recipientId: string, messageIds: string[]): Promise<void>;
}

export interface IMarkConversationReadUseCase {
  execute(userId: string, conversationId: string): Promise<void>;
}
