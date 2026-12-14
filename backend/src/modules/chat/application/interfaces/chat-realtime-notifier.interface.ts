import { ConversationStatus, MessageDeliveryStatus } from '../../domain/enums/chat.enums';
import { ChatMessageResponseDto } from '../dtos/chat-message.dto';

export const CHAT_REALTIME_NOTIFIER = 'CHAT_REALTIME_NOTIFIER';

export interface ChatReceiptUpdatePayload {
  readonly conversationId: string;
  readonly messageIds: string[];
  readonly deliveryStatus: MessageDeliveryStatus;
  readonly updatedAt: Date;
}

export interface ChatUnreadUpdatePayload {
  readonly conversationId: string;
  readonly totalUnreadCount: number;
}

export interface ChatConversationUpdatedPayload {
  readonly conversationId: string;
  readonly status: ConversationStatus;
  readonly updatedAt: Date;
}

export interface ChatViewOnceConsumedPayload {
  readonly conversationId: string;
  readonly messageId: string;
  readonly consumedBy: string;
  readonly consumedAt: Date;
}

export interface ChatPresenceUpdatePayload {
  readonly userId: string;
  readonly isOnline: boolean;
}

export interface IChatRealtimeNotifier {
  notifyNewMessage(recipientId: string, message: ChatMessageResponseDto): void;
  notifyReceiptUpdate(userId: string, payload: ChatReceiptUpdatePayload): void;
  notifyUnreadUpdate(userId: string, payload: ChatUnreadUpdatePayload): void;
  notifyConversationUpdated(userId: string, payload: ChatConversationUpdatedPayload): void;
  notifyViewOnceConsumed(userId: string, payload: ChatViewOnceConsumedPayload): void;
}
