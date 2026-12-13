import { Inject, Injectable } from '@nestjs/common';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { dispatchDeliveredReceiptUpdates } from '../helpers/chat-delivery-receipt.helper';
import { IMarkMessagesDeliveredUseCase } from '../interfaces/chat-message.use-cases.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';

@Injectable()
export class MarkMessagesDeliveredUseCase implements IMarkMessagesDeliveredUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
  ) {}

  async execute(recipientId: string, messageIds: string[]): Promise<void> {
    if (!messageIds.length) return;
    const now = new Date();
    const result = await this._messageRepo.markDeliveredByIds(recipientId, messageIds, now);
    await dispatchDeliveredReceiptUpdates(
      result.messageIds,
      now,
      this._messageRepo,
      this._conversationRepo,
      this._realtimeNotifier,
    );
  }
}
