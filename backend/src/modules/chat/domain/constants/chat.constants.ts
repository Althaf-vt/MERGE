import { MessageDeliveryStatus } from '../enums/chat.enums';

export const CHAT_DELIVERY_STATUS_RANK: Readonly<Record<MessageDeliveryStatus, number>> = {
  [MessageDeliveryStatus.SENT]: 1,
  [MessageDeliveryStatus.DELIVERED]: 2,
  [MessageDeliveryStatus.READ]: 3,
} as const;

export const CHAT_POLICY = {
  MAX_MESSAGE_LENGTH: 2000,
  PREVIEW_MAX_LENGTH: 120,
  PREVIEW_ELLIPSIS: '...',
  CLIENT_MESSAGE_ID_MAX_LENGTH: 100,
  DEFAULT_PAGE: 1,
  MIN_LIMIT: 1,
  DEFAULT_CONVERSATIONS_LIMIT: 20,
  MAX_CONVERSATIONS_LIMIT: 50,
  DEFAULT_MESSAGES_LIMIT: 30,
  MAX_MESSAGES_LIMIT: 100,
  UNKNOWN_PARTNER_DISPLAY_NAME: 'MERGE User',
  BEARER_PREFIX: 'Bearer ',
  SOCKET_NAMESPACE: '/chat',
  USER_ROOM_PREFIX: 'user:',
  CONVERSATION_ROOM_PREFIX: 'conversation:',
  IMAGE_UPLOAD_FIELD: 'file',
  MAX_IMAGE_BYTES: 5 * 1024 * 1024,
  DEFAULT_IMAGE_PRESIGN_TTL_SECONDS: 900,
  DEFAULT_VIEW_ONCE_PRESIGN_TTL_SECONDS: 60,
  IMAGE_PREVIEW_LABEL: 'Photo',
  VIEW_ONCE_IMAGE_PREVIEW_LABEL: 'View-once photo',
} as const;

export const CHAT_SOCKET_EVENTS = {
  SEND_MESSAGE: 'chat:send_message',
  ACK_DELIVERED: 'chat:ack_delivered',
  MARK_READ: 'chat:mark_read',
  JOIN_CONVERSATION: 'chat:join_conversation',
  LEAVE_CONVERSATION: 'chat:leave_conversation',
  NEW_MESSAGE: 'chat:new_message',
  RECEIPT_UPDATE: 'chat:receipt_update',
  UNREAD_UPDATE: 'chat:unread_update',
  CONVERSATION_UPDATED: 'chat:conversation_updated',
  VIEW_ONCE_CONSUMED: 'chat:view_once_consumed',
  ERROR: 'chat:error',
} as const;

export const CHAT_REDIS_KEYS = {
  RATE_LIMIT_PREFIX: 'chat:rate-limit',
  RATE_LIMIT_SCOPE_MESSAGE: 'send_message',
  PRESENCE_SOCKETS_PREFIX: 'chat:presence:sockets',
} as const;
