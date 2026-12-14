export const CHAT_TRANSPORT = {
  SOCKET_NAMESPACE: '/chat',
  USER_ROOM_PREFIX: 'user:',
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
