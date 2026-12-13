export const CHAT_PUSH_ALERT_SERVICE = 'CHAT_PUSH_ALERT_SERVICE';

export interface ChatPushAlertPayload {
  readonly recipientId: string;
  readonly senderId: string;
  readonly conversationId: string;
  readonly messageId: string;
  readonly previewText: string;
}

export interface IChatPushAlertService {
  dispatchNewMessageAlert(payload: ChatPushAlertPayload): Promise<void>;
}
