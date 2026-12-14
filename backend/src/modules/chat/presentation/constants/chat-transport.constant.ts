export const CHAT_TRANSPORT = {
  SOCKET_NAMESPACE: '/chat',
  USER_ROOM_PREFIX: 'user:',
  CONVERSATION_ROOM_PREFIX: 'conversation:',
  IMAGE_UPLOAD_FIELD: 'file',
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
