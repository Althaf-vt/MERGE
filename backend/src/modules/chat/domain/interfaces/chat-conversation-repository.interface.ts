import { MessageDeliveryStatus } from '../enums/chat.enums';
import { ChatConversation } from '../entities/chat-conversation.entity';
import {
  ChatConversationPage,
  ChatConversationPageQuery,
  RecordConversationMessageParams,
} from '../interfaces/chat-conversation.types';
import { ParticipantPairVO } from '../value-objects/participant-pair.vo';

export const CHAT_CONVERSATION_REPOSITORY = 'CHAT_CONVERSATION_REPOSITORY';

export interface ChatConversationDashboardSnapshot {
  readonly activeConversations: number;
  readonly pendingMessageRequests: number;
}

export interface IChatConversationRepository {
  findById(id: string): Promise<ChatConversation | null>;
  findByParticipantPair(pair: ParticipantPairVO): Promise<ChatConversation | null>;
  findOrCreateDirect(pair: ParticipantPairVO): Promise<ChatConversation>;
  findOrCreateMessageRequest(
    pair: ParticipantPairVO,
    initiatorId: string,
    recipientId: string,
  ): Promise<ChatConversation>;
  findUserConversationsPaginated(query: ChatConversationPageQuery): Promise<ChatConversationPage<ChatConversation>>;
  recordLatestMessageAndIncrementUnread(
    conversationId: string,
    params: RecordConversationMessageParams,
  ): Promise<ChatConversation | null>;
  markLastMessageStatusIfMatches(
    conversationId: string,
    messageId: string,
    status: MessageDeliveryStatus,
  ): Promise<void>;
  resetUnreadCount(conversationId: string, userId: string, markLatestRead?: boolean): Promise<void>;
  sumUnreadCountsForUser(userId: string): Promise<number>;
  acceptMessageRequest(conversationId: string, recipientId: string, now?: Date): Promise<ChatConversation | null>;
  declineMessageRequest(conversationId: string, recipientId: string, now?: Date): Promise<ChatConversation | null>;
  declinePendingRequestBetween(pair: ParticipantPairVO, now?: Date): Promise<ChatConversation | null>;
  setParticipantHidden(
    conversationId: string,
    userId: string,
    isHidden: boolean,
    now?: Date,
  ): Promise<ChatConversation | null>;
  setParticipantMuted(
    conversationId: string,
    userId: string,
    isMuted: boolean,
    now?: Date,
  ): Promise<ChatConversation | null>;
  getDashboardCounts(): Promise<ChatConversationDashboardSnapshot>;
}
