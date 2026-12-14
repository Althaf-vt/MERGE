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
  IMAGE_PREVIEW_LABEL: 'Photo',
  VIEW_ONCE_IMAGE_PREVIEW_LABEL: 'View-once photo',
  RATE_LIMIT_SCOPE_MESSAGE: 'send_message',
} as const;

export const CALL_POLICY = {
  CALL_ID_PREFIX: 'MRG-CALL-',
  ID_MAX_LENGTH: 100,
  SDP_MAX_LENGTH: 65536,
  SDP_MID_MAX_LENGTH: 64,
  ICE_CANDIDATE_MAX_LENGTH: 4096,
  MIN_ICE_LINE_INDEX: 0,
  MS_PER_SECOND: 1000,
} as const;
