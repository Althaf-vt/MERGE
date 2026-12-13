import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { MessageDeliveryStatus } from '../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../domain/interfaces/chat-conversation-repository.interface';
import { IChatMessageRepository } from '../../domain/interfaces/chat-message-repository.interface';
import { IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';

export async function dispatchDeliveredReceiptUpdates(
  messageIds: string[],
  updatedAt: Date,
  messageRepo: IChatMessageRepository,
  conversationRepo: IChatConversationRepository,
  realtimeNotifier: IChatRealtimeNotifier,
): Promise<void> {
  if (!messageIds.length) return;

  const loaded = await Promise.all(messageIds.map((id) => messageRepo.findById(id)));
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
        conversationRepo.markLastMessageStatusIfMatches(conversationId, id, MessageDeliveryStatus.DELIVERED),
      ),
    );
    realtimeNotifier.notifyReceiptUpdate(group.senderId, {
      conversationId,
      messageIds: group.ids,
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      updatedAt,
    });
  }
}
