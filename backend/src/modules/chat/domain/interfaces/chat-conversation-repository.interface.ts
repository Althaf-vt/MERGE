import { MessageDeliveryStatus } from '../enums/chat.enums';
import { ChatConversation } from '../entities/chat-conversation.entity';
import {
  ChatConversationPage,
  ChatConversationPageQuery,
  RecordConversationMessageParams,
} from '../interfaces/chat-conversation.types';
import { ParticipantPairVO } from '../value-objects/participant-pair.vo';

export const CHAT_CONVERSATION_REPOSITORY = 'CHAT_CONVERSATION_REPOSITORY';

export interface IChatConversationRepository {
  findById(id: string): Promise<ChatConversation | null>;
  findByParticipantPair(pair: ParticipantPairVO): Promise<ChatConversation | null>;
  findOrCreateDirect(pair: ParticipantPairVO): Promise<ChatConversation>;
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
}
