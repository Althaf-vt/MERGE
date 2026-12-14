import type { CallEndReason, ChatInboxTab, MessageDeliveryStatus } from '../types/chat.types';

export const CHAT_TRANSPORT = {
    SOCKET_NAMESPACE: '/chat',
    IMAGE_UPLOAD_FIELD: 'file',
} as const;

export const CHAT_SOCKET_EVENTS = {
    SEND_MESSAGE: 'chat:send_message',
    ACK_DELIVERED: 'chat:ack_delivered',
    MARK_READ: 'chat:mark_read',
    NEW_MESSAGE: 'chat:new_message',
    RECEIPT_UPDATE: 'chat:receipt_update',
    UNREAD_UPDATE: 'chat:unread_update',
    CONVERSATION_UPDATED: 'chat:conversation_updated',
    VIEW_ONCE_CONSUMED: 'chat:view_once_consumed',
    PRESENCE_UPDATE: 'chat:presence_update',
    CALL_INITIATE: 'call:initiate',
    CALL_ACCEPT: 'call:accept',
    CALL_DECLINE: 'call:decline',
    CALL_OFFER: 'call:offer',
    CALL_ANSWER: 'call:answer',
    CALL_ICE_CANDIDATE: 'call:ice_candidate',
    CALL_END: 'call:end',
    CALL_RINGING: 'call:ringing',
    CALL_INCOMING: 'call:incoming',
    CALL_ACCEPTED: 'call:accepted',
    CALL_ENDED: 'call:ended',
    ERROR: 'chat:error',
} as const;

export const CHAT_POLICY = {
    MAX_MESSAGE_LENGTH: 2000,
    CLIENT_MESSAGE_ID_MAX_LENGTH: 100,
    DEFAULT_PAGE: 1,
    DEFAULT_CONVERSATIONS_LIMIT: 20,
    MAX_CONVERSATIONS_LIMIT: 50,
    DEFAULT_MESSAGES_LIMIT: 30,
    MAX_MESSAGES_LIMIT: 100,
    MAX_IMAGE_BYTES: 5 * 1024 * 1024,
    ALLOWED_IMAGE_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'] as const,
    UNKNOWN_PARTNER_DISPLAY_NAME: 'MERGE User',
    IMAGE_PREVIEW_LABEL: 'Photo',
    VIEW_ONCE_IMAGE_PREVIEW_LABEL: 'View-once photo',
} as const;

export const CHAT_DELIVERY_STATUS_LABELS: Readonly<Record<MessageDeliveryStatus, string>> = {
    SENT: 'Sent',
    DELIVERED: 'Delivered',
    READ: 'Seen',
} as const;

export const CHAT_INBOX_TABS: ReadonlyArray<{ value: ChatInboxTab; label: string }> = [
    { value: 'ACTIVE', label: 'Active' },
    { value: 'REQUESTS', label: 'Message Requests' },
    { value: 'HIDDEN', label: 'Hidden' },
];

export const CALL_END_REASON_LABELS: Readonly<Record<CallEndReason, string>> = {
    COMPLETED: 'Call ended',
    DECLINED: 'Call declined',
    MISSED: 'No answer',
    CANCELLED: 'Call cancelled',
    FAILED: 'Call failed',
} as const;
