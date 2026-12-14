import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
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

  it('creates normal and view-once image messages and validates media invariants', () => {
    const image = ChatMessage.createImage({
      id: 'msg-img-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      mediaKey: 'chat-media/conv-1/photo.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 1024,
      isViewOnce: false,
    });

    expect(image.type).toBe(MessageType.IMAGE);
    expect(image.isImageMessage()).toBe(true);
    expect(image.isViewOnce).toBe(false);
    expect(image.body).toBe('');
    expect(image.mediaKey).toBe('chat-media/conv-1/photo.jpg');

    expect(() =>
      ChatMessage.createImage({
        conversationId: 'conv-1',
        senderId: 'user-1',
        recipientId: 'user-2',
        mediaKey: '   ',
        mediaMimeType: 'image/jpeg',
        mediaSizeBytes: 1024,
        isViewOnce: false,
      }),
    ).toThrow(DomainException);

    expect(() =>
      ChatMessage.createImage({
        conversationId: 'conv-1',
        senderId: 'user-1',
        recipientId: 'user-2',
        mediaKey: 'chat-media/conv-1/photo.jpg',
        mediaMimeType: 'image/jpeg',
        mediaSizeBytes: 0,
        isViewOnce: true,
      }),
    ).toThrow(DomainException);
  });

  it('enforces recipient-only single-use consumption on view-once images', () => {
    const viewOnce = ChatMessage.createImage({
      id: 'msg-vo-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      mediaKey: 'chat-media/conv-1/secret.webp',
      mediaMimeType: 'image/webp',
      mediaSizeBytes: 2048,
      isViewOnce: true,
      caption: 'Look quick!',
    });

    expect(viewOnce.type).toBe(MessageType.VIEW_ONCE_IMAGE);
    expect(viewOnce.isViewOnce).toBe(true);
    expect(viewOnce.isViewOnceConsumed()).toBe(false);

    try {
      viewOnce.consumeViewOnce('user-1');
      throw new Error('Expected DomainException');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.FORBIDDEN);
    }

    const consumedAt = new Date('2026-12-14T10:55:00.000Z');
    viewOnce.consumeViewOnce('user-2', consumedAt);

    expect(viewOnce.isViewOnceConsumed()).toBe(true);
    expect(viewOnce.viewOnceConsumedAt).toEqual(consumedAt);
    expect(viewOnce.viewOnceConsumedBy).toBe('user-2');

    try {
      viewOnce.consumeViewOnce('user-2');
      throw new Error('Expected DomainException');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.CONFLICT);
    }
  });
});
