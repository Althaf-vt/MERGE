import { Model, Types } from 'mongoose';
import {
  ChatInboxTab,
  ConversationStatus,
  MessageDeliveryStatus,
  MessageType,
} from '../../../../domain/enums/chat.enums';
import { ChatConversationDocument } from '../../schemas/chat-conversation.schema';
import { ChatMessageDocument } from '../../schemas/chat-message.schema';
import { MongoChatConversationRepository } from '../mongo-chat-conversation.repository';
import { MongoChatMessageRepository } from '../mongo-chat-message.repository';

describe('MongoChatRepositories', () => {
  it('filters conversations by ACTIVE, REQUESTS, and HIDDEN inbox tabs', async () => {
    const execMock = jest.fn().mockResolvedValue([]);
    const limitMock = jest.fn().mockReturnValue({ exec: execMock });
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    const findMock = jest.fn().mockReturnValue({ sort: sortMock });
    const countDocumentsMock = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(0) });

    const model = {
      find: findMock,
      countDocuments: countDocumentsMock,
    } as unknown as Model<ChatConversationDocument>;

    const repo = new MongoChatConversationRepository(model);

    await repo.findUserConversationsPaginated({ userId: 'user-1', tab: ChatInboxTab.ACTIVE, page: 1, limit: 20 });
    expect(findMock).toHaveBeenLastCalledWith({
      participantIds: 'user-1',
      status: ConversationStatus.ACTIVE,
      participantSettings: { $not: { $elemMatch: { userId: 'user-1', isHidden: true } } },
    });

    await repo.findUserConversationsPaginated({ userId: 'user-1', tab: ChatInboxTab.REQUESTS, page: 1, limit: 20 });
    expect(findMock).toHaveBeenLastCalledWith({
      participantIds: 'user-1',
      status: ConversationStatus.REQUEST,
      requestRecipientId: 'user-1',
      participantSettings: { $not: { $elemMatch: { userId: 'user-1', isHidden: true } } },
    });

    await repo.findUserConversationsPaginated({ userId: 'user-1', tab: ChatInboxTab.HIDDEN, page: 1, limit: 20 });
    expect(findMock).toHaveBeenLastCalledWith({
      participantIds: 'user-1',
      status: { $in: [ConversationStatus.ACTIVE, ConversationStatus.REQUEST] },
      participantSettings: { $elemMatch: { userId: 'user-1', isHidden: true } },
    });
  });

  it('pushes participantSettings fallback when pre-migration document lacks user entry', async () => {
    const conversationId = new Types.ObjectId().toString();
    const now = new Date('2026-12-14T11:10:00.000Z');
    const updatedDoc = {
      _id: new Types.ObjectId(conversationId),
      participantIds: ['user-1', 'user-2'],
      participantKey: 'user-1:user-2',
      status: ConversationStatus.ACTIVE,
      requestInitiatorId: null,
      requestRecipientId: null,
      lastMessageId: null,
      lastMessagePreview: null,
      lastMessageType: null,
      lastMessageSenderId: null,
      lastMessageDeliveryStatus: null,
      lastMessageAt: null,
      unreadCounts: [],
      participantSettings: [{ userId: 'user-1', isMuted: true, isHidden: false, mutedAt: now, hiddenAt: null }],
      createdAt: now,
      updatedAt: now,
    };

    const findOneAndUpdateMock = jest
      .fn()
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) })
      .mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(updatedDoc) });

    const model = { findOneAndUpdate: findOneAndUpdateMock } as unknown as Model<ChatConversationDocument>;
    const repo = new MongoChatConversationRepository(model);

    const result = await repo.setParticipantMuted(conversationId, 'user-1', true, now);
    expect(result?.isMutedFor('user-1')).toBe(true);
    expect(findOneAndUpdateMock).toHaveBeenCalledTimes(2);
  });

  it('executes atomic view-once consumption filter with viewOnceConsumedAt: null', async () => {
    const messageId = new Types.ObjectId().toString();
    const consumedAt = new Date('2026-12-14T11:12:00.000Z');
    const doc = {
      _id: new Types.ObjectId(messageId),
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      type: MessageType.VIEW_ONCE_IMAGE,
      body: '',
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      clientMessageId: null,
      mediaKey: 'chat-media/conv-1/one.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 1200,
      isViewOnce: true,
      viewOnceConsumedAt: consumedAt,
      viewOnceConsumedBy: 'user-2',
      deliveredAt: consumedAt,
      readAt: null,
      createdAt: consumedAt,
      updatedAt: consumedAt,
    };

    const findOneAndUpdateMock = jest.fn().mockReturnValue({ exec: jest.fn().mockResolvedValue(doc) });
    const model = { findOneAndUpdate: findOneAndUpdateMock } as unknown as Model<ChatMessageDocument>;
    const repo = new MongoChatMessageRepository(model);

    const consumed = await repo.consumeViewOnceAtomically(messageId, 'user-2', consumedAt);
    expect(consumed?.isViewOnceConsumed()).toBe(true);
    expect(findOneAndUpdateMock).toHaveBeenCalledWith(
      {
        _id: messageId,
        recipientId: 'user-2',
        type: MessageType.VIEW_ONCE_IMAGE,
        viewOnceConsumedAt: null,
      },
      {
        $set: {
          viewOnceConsumedAt: consumedAt,
          viewOnceConsumedBy: 'user-2',
          updatedAt: consumedAt,
        },
      },
      { returnDocument: 'after' },
    );

    expect(await repo.consumeViewOnceAtomically('invalid-id', 'user-2', consumedAt)).toBeNull();
  });
});
