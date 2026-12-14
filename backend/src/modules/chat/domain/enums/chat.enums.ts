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
