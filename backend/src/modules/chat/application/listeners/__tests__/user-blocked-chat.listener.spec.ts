jest.mock('@nestjs/event-emitter', () => ({
  OnEvent: () => () => undefined,
}));

import { BlockReason } from '../../../../users/domain/enums/user.enums';
import { UserBlockedDomainEvent } from '../../../../users/domain/events/user-blocked.domain-event';
import { UserUnblockedDomainEvent } from '../../../../users/domain/events/user-unblocked.domain-event';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ConversationStatus } from '../../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatRealtimeNotifier } from '../../interfaces/chat-realtime-notifier.interface';
import { UserBlockedChatListener } from '../user-blocked-chat.listener';

describe('UserBlockedChatListener', () => {
  const createDeps = () => {
    const declinePendingRequestBetweenMock = jest.fn();
    const findByParticipantPairMock = jest.fn();
    const sumUnreadCountsForUserMock = jest.fn().mockResolvedValue(0);
    const notifyConversationUpdatedMock = jest.fn();
    const notifyUnreadUpdateMock = jest.fn();

    const conversationRepo: jest.Mocked<IChatConversationRepository> = {
      findById: jest.fn(),
      findByParticipantPair: findByParticipantPairMock,
      findOrCreateDirect: jest.fn(),
      findOrCreateMessageRequest: jest.fn(),
      findUserConversationsPaginated: jest.fn(),
      recordLatestMessageAndIncrementUnread: jest.fn(),
      markLastMessageStatusIfMatches: jest.fn(),
      resetUnreadCount: jest.fn(),
      sumUnreadCountsForUser: sumUnreadCountsForUserMock,
      acceptMessageRequest: jest.fn(),
      declineMessageRequest: jest.fn(),
      declinePendingRequestBetween: declinePendingRequestBetweenMock,
      setParticipantHidden: jest.fn(),
      setParticipantMuted: jest.fn(),
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: jest.fn(),
      notifyReceiptUpdate: jest.fn(),
      notifyUnreadUpdate: notifyUnreadUpdateMock,
      notifyConversationUpdated: notifyConversationUpdatedMock,
      notifyViewOnceConsumed: jest.fn(),
    };

    return {
      declinePendingRequestBetweenMock,
      findByParticipantPairMock,
      notifyConversationUpdatedMock,
      notifyUnreadUpdateMock,
      listener: new UserBlockedChatListener(conversationRepo, realtimeNotifier),
    };
  };

  it('declines pending request conversation and notifies both users + unread count on block', async () => {
    const declinedConv = ChatConversation.reconstitute({
      ...ChatConversation.createMessageRequest({
        id: 'conv-req-1',
        initiatorId: 'user-2',
        recipientId: 'user-1',
      }).toJSON(),
      status: ConversationStatus.DECLINED,
    });

    const { listener, declinePendingRequestBetweenMock, notifyConversationUpdatedMock, notifyUnreadUpdateMock } =
      createDeps();
    declinePendingRequestBetweenMock.mockResolvedValue(declinedConv);

    await listener.handle(new UserBlockedDomainEvent('user-1', 'user-2', BlockReason.HARASSMENT));

    expect(notifyConversationUpdatedMock).toHaveBeenCalledTimes(2);
    expect(notifyUnreadUpdateMock).toHaveBeenCalledWith('user-2', {
      conversationId: 'conv-req-1',
      totalUnreadCount: 0,
    });
  });

  it('notifies both users for active conversation when block occurs', async () => {
    const activeConv = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const { listener, declinePendingRequestBetweenMock, findByParticipantPairMock, notifyConversationUpdatedMock } =
      createDeps();
    declinePendingRequestBetweenMock.mockResolvedValue(null);
    findByParticipantPairMock.mockResolvedValue(activeConv);

    await listener.handle(new UserBlockedDomainEvent('user-1', 'user-2', BlockReason.PERSONAL_PREFERENCE));

    expect(notifyConversationUpdatedMock).toHaveBeenCalledTimes(2);
  });

  it('notifies both users when an unblock event occurs on an existing conversation', async () => {
    const activeConv = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const { listener, findByParticipantPairMock, notifyConversationUpdatedMock } = createDeps();
    findByParticipantPairMock.mockResolvedValue(activeConv);

    await listener.handleUnblocked(new UserUnblockedDomainEvent('user-1', 'user-2'));

    expect(notifyConversationUpdatedMock).toHaveBeenCalledTimes(2);
  });
});
