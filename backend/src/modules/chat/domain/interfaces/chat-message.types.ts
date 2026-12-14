import { MessageDeliveryStatus, MessageType } from '../enums/chat.enums';

export interface ChatMessageProps {
  id?: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  type: MessageType;
  body: string;
  deliveryStatus: MessageDeliveryStatus;
  clientMessageId: string | null;
  mediaKey?: string | null;
  mediaMimeType?: string | null;
  mediaSizeBytes?: number | null;
  isViewOnce?: boolean;
  viewOnceConsumedAt?: Date | null;
  viewOnceConsumedBy?: string | null;
  deliveredAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateChatMessageParams {
  id?: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  body: string;
  clientMessageId?: string | null;
  now?: Date;
}

export interface CreateChatImageMessageParams {
  id?: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  mediaKey: string;
  mediaMimeType: string;
  mediaSizeBytes: number;
  isViewOnce: boolean;
  caption?: string | null;
  clientMessageId?: string | null;
  now?: Date;
}

export interface ChatMessageSnapshot {
  id?: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  type: MessageType;
  body: string;
  deliveryStatus: MessageDeliveryStatus;
  clientMessageId: string | null;
  mediaKey: string | null;
  mediaMimeType: string | null;
  mediaSizeBytes: number | null;
  isViewOnce: boolean;
  viewOnceConsumedAt: Date | null;
  viewOnceConsumedBy: string | null;
  deliveredAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessagePageQuery {
  conversationId: string;
  page: number;
  limit: number;
}

export interface ChatMessagePage<T> {
  readonly items: T[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface MarkMessagesDeliveredResult {
  readonly updatedCount: number;
  readonly messageIds: string[];
}

export interface MarkConversationReadResult {
  readonly updatedCount: number;
  readonly messageIds: string[];
  readonly readAt: Date;
}
