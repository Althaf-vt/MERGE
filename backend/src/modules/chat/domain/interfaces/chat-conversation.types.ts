import { ConversationStatus, MessageDeliveryStatus, MessageType } from '../enums/chat.enums';

export interface ParticipantPairProps {
  userAId: string;
  userBId: string;
}

export interface ConversationUnreadEntry {
  userId: string;
  count: number;
}

export interface ChatConversationProps {
  id?: string;
  participantIds: [string, string];
  participantKey: string;
  status: ConversationStatus;
  lastMessageId: string | null;
  lastMessagePreview: string | null;
  lastMessageType: MessageType | null;
  lastMessageSenderId: string | null;
  lastMessageDeliveryStatus: MessageDeliveryStatus | null;
  lastMessageAt: Date | null;
  unreadCounts: ConversationUnreadEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDirectConversationParams {
  id?: string;
  userAId: string;
  userBId: string;
  now?: Date;
}

export interface RecordConversationMessageParams {
  messageId: string;
  senderId: string;
  recipientId: string;
  messageType: MessageType;
  previewText: string;
  deliveryStatus: MessageDeliveryStatus;
  sentAt: Date;
}

export interface ChatConversationSnapshot {
  id?: string;
  participantIds: [string, string];
  participantKey: string;
  status: ConversationStatus;
  lastMessageId: string | null;
  lastMessagePreview: string | null;
  lastMessageType: MessageType | null;
  lastMessageSenderId: string | null;
  lastMessageDeliveryStatus: MessageDeliveryStatus | null;
  lastMessageAt: Date | null;
  unreadCounts: ConversationUnreadEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatConversationPageQuery {
  userId: string;
  page: number;
  limit: number;
}

export interface ChatConversationPage<T> {
  readonly items: T[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}
