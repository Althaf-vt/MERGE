import { Types } from 'mongoose';
import { ChatConversation } from '../../../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../../../domain/entities/chat-message.entity';
import { ConversationStatus, MessageDeliveryStatus, MessageType } from '../../../../domain/enums/chat.enums';
import { ChatConversationDocument } from '../../schemas/chat-conversation.schema';
import { ChatMessageDocument } from '../../schemas/chat-message.schema';
import { ChatConversationPersistenceMapper } from '../chat-conversation-persistence.mapper';
import { ChatMessagePersistenceMapper } from '../chat-message-persistence.mapper';

describe('ChatPersistenceMappers', () => {
  it('maps ChatConversation request actors and per-user settings between schema and domain', () => {
    const now = new Date('2026-12-14T11:00:00.000Z');
    const doc = {
      _id: new Types.ObjectId(),
      participantIds: ['user-1', 'user-2'],
      participantKey: 'user-1:user-2',
      status: ConversationStatus.REQUEST,
      requestInitiatorId: 'user-1',
      requestRecipientId: 'user-2',
      lastMessageId: 'msg-1',
      lastMessagePreview: 'Hey there',
      lastMessageType: MessageType.TEXT,
      lastMessageSenderId: 'user-1',
      lastMessageDeliveryStatus: MessageDeliveryStatus.SENT,
      lastMessageAt: now,
      unreadCounts: [
        { userId: 'user-1', count: 0 },
        { userId: 'user-2', count: 1 },
      ],
      participantSettings: [
        { userId: 'user-1', isMuted: true, isHidden: false, mutedAt: now, hiddenAt: null },
        { userId: 'user-2', isMuted: false, isHidden: true, mutedAt: null, hiddenAt: now },
      ],
      createdAt: now,
      updatedAt: now,
    } as unknown as ChatConversationDocument;

    const domain = ChatConversationPersistenceMapper.toDomain(doc);
    expect(domain.status).toBe(ConversationStatus.REQUEST);
    expect(domain.requestInitiatorId).toBe('user-1');
    expect(domain.requestRecipientId).toBe('user-2');
    expect(domain.isMutedFor('user-1')).toBe(true);
    expect(domain.isHiddenFor('user-2')).toBe(true);

    const persistence = ChatConversationPersistenceMapper.toPersistence(domain);
    expect(persistence.requestInitiatorId).toBe('user-1');
    expect(persistence.requestRecipientId).toBe('user-2');
    expect(persistence.participantSettings).toHaveLength(2);
  });

  it('maps ChatMessage media and view-once fields between schema and domain', () => {
    const now = new Date('2026-12-14T11:05:00.000Z');
    const doc = {
      _id: new Types.ObjectId(),
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      type: MessageType.VIEW_ONCE_IMAGE,
      body: '',
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      clientMessageId: 'client-img-1',
      mediaKey: 'chat-media/conv-1/photo.webp',
      mediaMimeType: 'image/webp',
      mediaSizeBytes: 4096,
      isViewOnce: true,
      viewOnceConsumedAt: now,
      viewOnceConsumedBy: 'user-2',
      deliveredAt: now,
      readAt: null,
      createdAt: now,
      updatedAt: now,
    } as unknown as ChatMessageDocument;

    const domain = ChatMessagePersistenceMapper.toDomain(doc);
    expect(domain).toBeInstanceOf(ChatMessage);
    expect(domain.type).toBe(MessageType.VIEW_ONCE_IMAGE);
    expect(domain.mediaKey).toBe('chat-media/conv-1/photo.webp');
    expect(domain.isViewOnceConsumed()).toBe(true);
    expect(domain.viewOnceConsumedBy).toBe('user-2');

    const persistence = ChatMessagePersistenceMapper.toPersistence(domain);
    expect(persistence.mediaKey).toBe('chat-media/conv-1/photo.webp');
    expect(persistence.mediaMimeType).toBe('image/webp');
    expect(persistence.mediaSizeBytes).toBe(4096);
    expect(persistence.isViewOnce).toBe(true);
    expect(persistence.viewOnceConsumedAt).toEqual(now);
    expect(persistence.viewOnceConsumedBy).toBe('user-2');
  });

  it('round-trips freshly created ChatConversation domain entity', () => {
    const conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    conversation.hideForUser('user-1');
    const persistence = ChatConversationPersistenceMapper.toPersistence(conversation);

    expect(persistence.requestInitiatorId).toBeNull();
    expect(persistence.requestRecipientId).toBeNull();
    expect(Array.isArray(persistence.participantSettings)).toBe(true);
  });
});
