import {
  ChatConversationPreviewDto,
  ChatUnreadCountDto,
  GetConversationsQueryDto,
  PaginatedChatConversationsDto,
} from '../dtos/chat-conversation.dto';

export const ENSURE_DIRECT_CONVERSATION_USE_CASE = 'ENSURE_DIRECT_CONVERSATION_USE_CASE';
export const GET_CONVERSATION_PREVIEWS_USE_CASE = 'GET_CONVERSATION_PREVIEWS_USE_CASE';
export const GET_UNREAD_COUNT_USE_CASE = 'GET_UNREAD_COUNT_USE_CASE';
export const ACCEPT_MESSAGE_REQUEST_USE_CASE = 'ACCEPT_MESSAGE_REQUEST_USE_CASE';
export const DECLINE_MESSAGE_REQUEST_USE_CASE = 'DECLINE_MESSAGE_REQUEST_USE_CASE';
export const SET_CONVERSATION_HIDDEN_USE_CASE = 'SET_CONVERSATION_HIDDEN_USE_CASE';
export const SET_CONVERSATION_MUTED_USE_CASE = 'SET_CONVERSATION_MUTED_USE_CASE';
export const BLOCK_CHAT_PARTICIPANT_USE_CASE = 'BLOCK_CHAT_PARTICIPANT_USE_CASE';

export interface IEnsureDirectConversationUseCase {
  execute(userId: string, targetUserId: string): Promise<ChatConversationPreviewDto>;
}

export interface IGetConversationPreviewsUseCase {
  execute(userId: string, query: GetConversationsQueryDto): Promise<PaginatedChatConversationsDto>;
}

export interface IGetUnreadCountUseCase {
  execute(userId: string): Promise<ChatUnreadCountDto>;
}

export interface IAcceptMessageRequestUseCase {
  execute(userId: string, conversationId: string): Promise<ChatConversationPreviewDto>;
}

export interface IDeclineMessageRequestUseCase {
  execute(userId: string, conversationId: string): Promise<void>;
}

export interface ISetConversationHiddenUseCase {
  execute(userId: string, conversationId: string, isHidden: boolean): Promise<ChatConversationPreviewDto>;
}

export interface ISetConversationMutedUseCase {
  execute(userId: string, conversationId: string, isMuted: boolean): Promise<ChatConversationPreviewDto>;
}

export interface IBlockChatParticipantUseCase {
  execute(userId: string, conversationId: string, reason?: string): Promise<void>;
}
