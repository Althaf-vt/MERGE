import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { MessageDeliveryStatus } from '../../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatMessageRepository } from '../../../domain/interfaces/chat-message-repository.interface';
import { IChatRealtimeNotifier } from '../../interfaces/chat-realtime-notifier.interface';
import { ChatDeliveryReceiptDispatcher } from '../chat-delivery-receipt.dispatcher';

describe('ChatDeliveryReceiptDispatcher', () => {
  let findMessageByIdMock: jest.Mock<Promise<ChatMessage | null>, [string]>;
  let markLastMessageStatusMock: jest.Mock<Promise<void>, [string, string, MessageDeliveryStatus]>;
  let notifyReceiptUpdateMock: jest.Mock;
  let dispatcher: ChatDeliveryReceiptDispatcher;

  beforeEach(() => {
    findMessageByIdMock = jest.fn<Promise<ChatMessage | null>, [string]>();
    markLastMessageStatusMock = jest
      .fn<Promise<void>, [string, string, MessageDeliveryStatus]>()
      .mockResolvedValue(undefined);
    notifyReceiptUpdateMock = jest.fn();

    const messageRepo: jest.Mocked<IChatMessageRepository> = {
      create: jest.fn(),
      findById: findMessageByIdMock,
      findByClientMessageId: jest.fn(),
      findPaginatedByConversation: jest.fn(),
      markDeliveredByIds: jest.fn(),
      markAllPendingAsDeliveredForRecipient: jest.fn(),
      markConversationMessagesRead: jest.fn(),
      consumeViewOnceAtomically: jest.fn(),
    };
    const conversationRepo: jest.Mocked<IChatConversationRepository> = {
      findById: jest.fn(),
      findByParticipantPair: jest.fn(),
      findOrCreateDirect: jest.fn(),
      findOrCreateMessageRequest: jest.fn(),
      findUserConversationsPaginated: jest.fn(),
      recordLatestMessageAndIncrementUnread: jest.fn(),
      markLastMessageStatusIfMatches: markLastMessageStatusMock,
      resetUnreadCount: jest.fn(),
      sumUnreadCountsForUser: jest.fn(),
      acceptMessageRequest: jest.fn(),
      declineMessageRequest: jest.fn(),
      declinePendingRequestBetween: jest.fn(),
      setParticipantHidden: jest.fn(),
      setParticipantMuted: jest.fn(),
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: jest.fn(),
      notifyReceiptUpdate: notifyReceiptUpdateMock,
      notifyUnreadUpdate: jest.fn(),
      notifyConversationUpdated: jest.fn(),
      notifyViewOnceConsumed: jest.fn(),
    };

    dispatcher = new ChatDeliveryReceiptDispatcher(messageRepo, conversationRepo, realtimeNotifier);
  });

  it('groups delivered messages by conversation and emits batched DELIVERED receipts to senders', async () => {
    const msg1 = ChatMessage.createText({
      id: 'm1',
      conversationId: 'c1',
      senderId: 'sender-1',
      recipientId: 'user-2',
      body: 'One',
    });
    const msg2 = ChatMessage.createText({
      id: 'm2',
      conversationId: 'c1',
      senderId: 'sender-1',
      recipientId: 'user-2',
      body: 'Two',
    });
    const msg3 = ChatMessage.createText({
      id: 'm3',
      conversationId: 'c2',
      senderId: 'sender-2',
      recipientId: 'user-2',
      body: 'Three',
    });

    findMessageByIdMock.mockImplementation((id) => {
      if (id === 'm1') return Promise.resolve(msg1);
      if (id === 'm2') return Promise.resolve(msg2);
      if (id === 'm3') return Promise.resolve(msg3);
      return Promise.resolve(null);
    });

    const updatedAt = new Date('2026-12-14T01:15:00.000Z');
    await dispatcher.dispatchDeliveredUpdates(['m1', 'm2', 'm3'], updatedAt);

    expect(markLastMessageStatusMock).toHaveBeenCalledTimes(3);
    expect(notifyReceiptUpdateMock).toHaveBeenCalledTimes(2);
    expect(notifyReceiptUpdateMock).toHaveBeenCalledWith('sender-1', {
      conversationId: 'c1',
      messageIds: ['m1', 'm2'],
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      updatedAt,
    });
    expect(notifyReceiptUpdateMock).toHaveBeenCalledWith('sender-2', {
      conversationId: 'c2',
      messageIds: ['m3'],
      deliveryStatus: MessageDeliveryStatus.DELIVERED,
      updatedAt,
    });
  });
});
