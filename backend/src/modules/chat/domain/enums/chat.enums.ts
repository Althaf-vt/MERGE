export enum ConversationStatus {
  ACTIVE = 'ACTIVE',
  REQUEST = 'REQUEST',
  HIDDEN = 'HIDDEN',
  DECLINED = 'DECLINED',
}

export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  VIEW_ONCE_IMAGE = 'VIEW_ONCE_IMAGE',
  CALL_LOG = 'CALL_LOG',
}

export enum MessageDeliveryStatus {
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  READ = 'READ',
}

export enum ChatInboxTab {
  ACTIVE = 'ACTIVE',
  REQUESTS = 'REQUESTS',
  HIDDEN = 'HIDDEN',
}

export enum CallType {
  AUDIO = 'AUDIO',
  VIDEO = 'VIDEO',
}

export enum CallStatus {
  RINGING = 'RINGING',
  ACTIVE = 'ACTIVE',
  ENDED = 'ENDED',
  MISSED = 'MISSED',
  DECLINED = 'DECLINED',
  FAILED = 'FAILED',
}

export enum CallEndReason {
  COMPLETED = 'COMPLETED',
  DECLINED = 'DECLINED',
  MISSED = 'MISSED',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED',
}
