import { Inject, Injectable } from '@nestjs/common';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import {
  CHAT_DELIVERY_RECEIPT_DISPATCHER,
  IChatDeliveryReceiptDispatcher,
} from '../interfaces/chat-delivery-receipt-dispatcher.interface';
import { IMarkPendingMessagesDeliveredUseCase } from '../interfaces/chat-message.use-cases.interface';

@Injectable()
export class MarkPendingMessagesDeliveredUseCase implements IMarkPendingMessagesDeliveredUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_DELIVERY_RECEIPT_DISPATCHER)
    private readonly _receiptDispatcher: IChatDeliveryReceiptDispatcher,
  ) {}

  async execute(recipientId: string): Promise<void> {
    const now = new Date();
    const result = await this._messageRepo.markAllPendingAsDeliveredForRecipient(recipientId, now);
    await this._receiptDispatcher.dispatchDeliveredUpdates(result.messageIds, now);
  }
}
