import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { MessageDeliveryStatus } from '../../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatMessageRepository } from '../../../domain/interfaces/chat-message-repository.interface';
import { MarkConversationReadResult } from '../../../domain/interfaces/chat-message.types';
import { IChatRealtimeNotifier } from '../../interfaces/chat-realtime-notifier.interface';
import { MarkConversationReadUseCase } from '../mark-conversation-read.use-case';

describe('MarkConversationReadUseCase', () => {
  let findConversationByIdMock: jest.Mock<Promise<ChatConversation | null>, [string]>;
  let resetUnreadCountMock: jest.Mock<Promise<void>, [string, string, boolean?]>;
  let markConversationReadMock: jest.Mock<Promise<MarkConversationReadResult>, [string, string, Date?]>;
  let notifyReceiptUpdateMock: jest.Mock;
  let notifyUnreadUpdateMock: jest.Mock;
  let useCase: MarkConversationReadUseCase;

  beforeEach(() => {
    const conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    findConversationByIdMock = jest.fn<Promise<ChatConversation | null>, [string]>().mockResolvedValue(conversation);
    resetUnreadCountMock = jest.fn<Promise<void>, [string, string, boolean?]>().mockResolvedValue(undefined);
    markConversationReadMock = jest
      .fn<Promise<MarkConversationReadResult>, [string, string, Date?]>()
      .mockResolvedValue({
        updatedCount: 2,
        messageIds: ['msg-1', 'msg-2'],
        readAt: new Date('2026-12-14T01:10:00.000Z'),
      });
    notifyReceiptUpdateMock = jest.fn();
    notifyUnreadUpdateMock = jest.fn();

    const conversationRepo: jest.Mocked<IChatConversationRepository> = {
      findById: findConversationByIdMock,
      findByParticipantPair: jest.fn(),
      findOrCreateDirect: jest.fn(),
      findOrCreateMessageRequest: jest.fn(),
      findUserConversationsPaginated: jest.fn(),
      recordLatestMessageAndIncrementUnread: jest.fn(),
      markLastMessageStatusIfMatches: jest.fn(),
      resetUnreadCount: resetUnreadCountMock,
      sumUnreadCountsForUser: jest.fn().mockResolvedValue(0),
      acceptMessageRequest: jest.fn(),
      declineMessageRequest: jest.fn(),
      declinePendingRequestBetween: jest.fn(),
      setParticipantHidden: jest.fn(),
      setParticipantMuted: jest.fn(),
    };
    const messageRepo: jest.Mocked<IChatMessageRepository> = {
      create: jest.fn(),
      findById: jest.fn(),
      findByClientMessageId: jest.fn(),
      findPaginatedByConversation: jest.fn(),
      markDeliveredByIds: jest.fn(),
      markAllPendingAsDeliveredForRecipient: jest.fn(),
      markConversationMessagesRead: markConversationReadMock,
      consumeViewOnceAtomically: jest.fn(),
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: jest.fn(),
      notifyReceiptUpdate: notifyReceiptUpdateMock,
      notifyUnreadUpdate: notifyUnreadUpdateMock,
      notifyConversationUpdated: jest.fn(),
      notifyViewOnceConsumed: jest.fn(),
    };

    useCase = new MarkConversationReadUseCase(conversationRepo, messageRepo, realtimeNotifier);
  });

  it('marks unread messages READ, resets unread count, and notifies both users', async () => {
    await useCase.execute('user-2', 'conv-1');

    expect(resetUnreadCountMock).toHaveBeenCalledWith('conv-1', 'user-2', true);
    expect(notifyUnreadUpdateMock).toHaveBeenCalledWith('user-2', { conversationId: 'conv-1', totalUnreadCount: 0 });
    expect(notifyReceiptUpdateMock).toHaveBeenCalledWith('user-1', {
      conversationId: 'conv-1',
      messageIds: ['msg-1', 'msg-2'],
      deliveryStatus: MessageDeliveryStatus.READ,
      updatedAt: new Date('2026-12-14T01:10:00.000Z'),
    });
  });

  it('skips partner receipt notification when zero unread messages were updated', async () => {
    markConversationReadMock.mockResolvedValue({ updatedCount: 0, messageIds: [], readAt: new Date() });

    await useCase.execute('user-2', 'conv-1');

    expect(notifyUnreadUpdateMock).toHaveBeenCalledTimes(1);
    expect(notifyReceiptUpdateMock).not.toHaveBeenCalled();
  });

  it('rejects non-participants and missing conversations', async () => {
    await expect(useCase.execute('user-3', 'conv-1')).rejects.toMatchObject({ code: ErrorCode.FORBIDDEN });

    findConversationByIdMock.mockResolvedValue(null);
    await expect(useCase.execute('user-2', 'missing')).rejects.toMatchObject({ code: ErrorCode.RESOURCE_NOT_FOUND });
  });
});
