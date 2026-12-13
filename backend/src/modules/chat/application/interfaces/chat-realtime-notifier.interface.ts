import { MessageDeliveryStatus } from '../../domain/enums/chat.enums';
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

export interface IChatRealtimeNotifier {
  notifyNewMessage(recipientId: string, message: ChatMessageResponseDto): void;
  notifyReceiptUpdate(userId: string, payload: ChatReceiptUpdatePayload): void;
  notifyUnreadUpdate(userId: string, payload: ChatUnreadUpdatePayload): void;
}
