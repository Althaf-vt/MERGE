import { Inject, Injectable } from '@nestjs/common';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { MessageDeliveryStatus } from '../../domain/enums/chat.enums';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { IChatDeliveryReceiptDispatcher } from '../interfaces/chat-delivery-receipt-dispatcher.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';

@Injectable()
export class ChatDeliveryReceiptDispatcher implements IChatDeliveryReceiptDispatcher {
  constructor(
    @Inject(CHAT_MESSAGE_REPOSITORY) private readonly _messageRepo: IChatMessageRepository,
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
  ) {}

  async dispatchDeliveredUpdates(messageIds: string[], updatedAt: Date): Promise<void> {
    if (!messageIds.length) return;

    const loaded = await Promise.all(messageIds.map((id) => this._messageRepo.findById(id)));
    const messages = loaded.filter((message): message is ChatMessage => message !== null);

    const byConversation = new Map<string, { senderId: string; ids: string[] }>();
    for (const message of messages) {
      const id = message.id ?? '';
      if (!id) continue;
      const existing = byConversation.get(message.conversationId);
      if (existing) {
        existing.ids.push(id);
      } else {
        byConversation.set(message.conversationId, { senderId: message.senderId, ids: [id] });
      }
    }

    for (const [conversationId, group] of byConversation.entries()) {
      await Promise.all(
        group.ids.map((id) =>
          this._conversationRepo.markLastMessageStatusIfMatches(conversationId, id, MessageDeliveryStatus.DELIVERED),
        ),
      );
      this._realtimeNotifier.notifyReceiptUpdate(group.senderId, {
        conversationId,
        messageIds: group.ids,
        deliveryStatus: MessageDeliveryStatus.DELIVERED,
        updatedAt,
      });
    }
  }
}
