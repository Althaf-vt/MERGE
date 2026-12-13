import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CHAT_POLICY } from '../../constants/chat.constants';
import { MessageDeliveryStatus, MessageType } from '../../enums/chat.enums';
import { ChatMessage } from '../chat-message.entity';

describe('ChatMessage', () => {
  it('validates text message invariants and rejects empty, oversized, or self messages', () => {
    const message = ChatMessage.createText({
      id: 'msg-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      body: '  Hello there!  ',
      clientMessageId: 'client-1',
    });

    expect(message.type).toBe(MessageType.TEXT);
    expect(message.body).toBe('Hello there!');
    expect(message.deliveryStatus).toBe(MessageDeliveryStatus.SENT);

    expect(() =>
      ChatMessage.createText({
        conversationId: 'conv-1',
        senderId: 'user-1',
        recipientId: 'user-2',
        body: '   ',
      }),
    ).toThrow(DomainException);

    expect(() =>
      ChatMessage.createText({
        conversationId: 'conv-1',
        senderId: 'user-1',
        recipientId: 'user-2',
        body: 'x'.repeat(CHAT_POLICY.MAX_MESSAGE_LENGTH + 1),
      }),
    ).toThrow(DomainException);

    expect(() =>
      ChatMessage.createText({
        conversationId: 'conv-1',
        senderId: 'user-1',
        recipientId: 'user-1',
        body: 'Hi',
      }),
    ).toThrow(DomainException);
  });

  it('enforces monotonic SENT -> DELIVERED -> READ receipt transitions', () => {
    const message = ChatMessage.createText({
      id: 'msg-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      body: 'Hello',
    });

    const deliveredAt = new Date('2026-12-14T01:05:00.000Z');
    const readAt = new Date('2026-12-14T01:06:00.000Z');

    expect(message.markDelivered(deliveredAt)).toBe(true);
    expect(message.deliveryStatus).toBe(MessageDeliveryStatus.DELIVERED);
    expect(message.deliveredAt).toEqual(deliveredAt);
    expect(message.markDelivered(new Date())).toBe(false);

    expect(message.markRead(readAt)).toBe(true);
    expect(message.deliveryStatus).toBe(MessageDeliveryStatus.READ);
    expect(message.readAt).toEqual(readAt);
    expect(message.markRead(new Date())).toBe(false);
    expect(message.markDelivered(new Date())).toBe(false);
  });
});
