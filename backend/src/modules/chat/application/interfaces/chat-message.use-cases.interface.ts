import {
  ChatMediaPresignResponseDto,
  ChatMessageResponseDto,
  GetConversationMessagesQueryDto,
  PaginatedChatMessagesDto,
  SendChatImageDto,
  SendChatMessageDto,
} from '../dtos/chat-message.dto';

export const GET_CONVERSATION_MESSAGES_USE_CASE = 'GET_CONVERSATION_MESSAGES_USE_CASE';
export const SEND_CHAT_MESSAGE_USE_CASE = 'SEND_CHAT_MESSAGE_USE_CASE';
export const SEND_CHAT_IMAGE_USE_CASE = 'SEND_CHAT_IMAGE_USE_CASE';
export const GET_CHAT_MESSAGE_MEDIA_URL_USE_CASE = 'GET_CHAT_MESSAGE_MEDIA_URL_USE_CASE';
export const CONSUME_VIEW_ONCE_IMAGE_USE_CASE = 'CONSUME_VIEW_ONCE_IMAGE_USE_CASE';
export const MARK_PENDING_MESSAGES_DELIVERED_USE_CASE = 'MARK_PENDING_MESSAGES_DELIVERED_USE_CASE';
export const MARK_MESSAGES_DELIVERED_USE_CASE = 'MARK_MESSAGES_DELIVERED_USE_CASE';
export const MARK_CONVERSATION_READ_USE_CASE = 'MARK_CONVERSATION_READ_USE_CASE';
export const CHAT_RATE_LIMIT_CONFIG = 'CHAT_RATE_LIMIT_CONFIG';
export const CHAT_MEDIA_PRESIGN_CONFIG = 'CHAT_MEDIA_PRESIGN_CONFIG';

export interface ChatRateLimitConfig {
  readonly maxMessages: number;
  readonly windowSeconds: number;
}

export interface ChatMediaPresignConfig {
  readonly imagePresignTtlSeconds: number;
  readonly viewOncePresignTtlSeconds: number;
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

export interface ISendChatImageUseCase {
  execute(
    senderId: string,
    conversationId: string,
    fileBuffer: Buffer,
    dto: SendChatImageDto,
  ): Promise<ChatMessageResponseDto>;
}

export interface IGetChatMessageMediaUrlUseCase {
  execute(userId: string, conversationId: string, messageId: string): Promise<ChatMediaPresignResponseDto>;
}

export interface IConsumeViewOnceImageUseCase {
  execute(userId: string, conversationId: string, messageId: string): Promise<ChatMediaPresignResponseDto>;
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
