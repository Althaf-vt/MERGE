export const CHAT_DELIVERY_RECEIPT_DISPATCHER = 'CHAT_DELIVERY_RECEIPT_DISPATCHER';

export interface IChatDeliveryReceiptDispatcher {
  dispatchDeliveredUpdates(messageIds: string[], updatedAt: Date): Promise<void>;
}
