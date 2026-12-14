jest.mock('@nestjs/event-emitter', () => ({
  OnEvent: () => () => undefined,
}));

import { PriorityIntroSentDomainEvent } from '../../../../connections/domain/events/priority-intro-sent.domain-event';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { ConversationStatus } from '../../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatMessageRepository } from '../../../domain/interfaces/chat-message-repository.interface';
import { IChatMediaStorageService } from '../../interfaces/chat-media-storage.interface';
import { ChatRateLimitConfig } from '../../interfaces/chat-message.use-cases.interface';
import { IChatParticipantEligibilityService } from '../../interfaces/chat-participant-eligibility.service.interface';
import { IChatPresenceService } from '../../interfaces/chat-presence.service.interface';
import { IChatPushAlertService } from '../../interfaces/chat-push-alert.interface';
import { IChatRateLimiter } from '../../interfaces/chat-rate-limiter.interface';
import { IChatRealtimeNotifier } from '../../interfaces/chat-realtime-notifier.interface';
import { ChatMessageDispatchService } from '../../services/chat-message-dispatch.service';
import { PriorityIntroSentChatListener } from '../priority-intro-sent-chat.listener';

describe('PriorityIntroSentChatListener', () => {
  const rateLimitConfig: ChatRateLimitConfig = { maxMessages: 30, windowSeconds: 60 };

  const createDeps = (conversation: ChatConversation) => {
    const createMessageMock = jest.fn((msg: ChatMessage) =>
      Promise.resolve(ChatMessage.reconstitute({ ...msg.toJSON(), id: 'msg-intro-1' })),
    );
    const recordLatestMock = jest.fn().mockResolvedValue(conversation);
    const isUserOnlineMock = jest.fn().mockResolvedValue(false);
    const notifyNewMessageMock = jest.fn();
    const notifyConversationUpdatedMock = jest.fn();
    const notifyUnreadUpdateMock = jest.fn();
    const dispatchPushAlertMock = jest.fn().mockResolvedValue(undefined);

    const conversationRepo: jest.Mocked<IChatConversationRepository> = {
      findById: jest.fn(),
      findByParticipantPair: jest.fn(),
      findOrCreateDirect: jest.fn(),
      findOrCreateMessageRequest: jest.fn().mockResolvedValue(conversation),
      findUserConversationsPaginated: jest.fn(),
      recordLatestMessageAndIncrementUnread: recordLatestMock,
      markLastMessageStatusIfMatches: jest.fn(),
      resetUnreadCount: jest.fn(),
      sumUnreadCountsForUser: jest.fn().mockResolvedValue(1),
      acceptMessageRequest: jest.fn(),
      declineMessageRequest: jest.fn(),
      declinePendingRequestBetween: jest.fn(),
      setParticipantHidden: jest.fn(),
      setParticipantMuted: jest.fn(),
    };
    const messageRepo: jest.Mocked<IChatMessageRepository> = {
      create: createMessageMock,
      findById: jest.fn(),
      findByClientMessageId: jest.fn(),
      findPaginatedByConversation: jest.fn(),
      markDeliveredByIds: jest.fn().mockResolvedValue({ updatedCount: 1, messageIds: ['msg-intro-1'] }),
      markAllPendingAsDeliveredForRecipient: jest.fn(),
      markConversationMessagesRead: jest.fn(),
      consumeViewOnceAtomically: jest.fn(),
    };
    const eligibilityService: jest.Mocked<IChatParticipantEligibilityService> = {
      ensureUsersCanChat: jest.fn(),
    };
    const rateLimiter: jest.Mocked<IChatRateLimiter> = {
      consume: jest.fn(),
    };
    const presenceService: jest.Mocked<IChatPresenceService> = {
      registerSocket: jest.fn(),
      unregisterSocket: jest.fn(),
      refreshPresence: jest.fn(),
      isUserOnline: isUserOnlineMock,
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: notifyNewMessageMock,
      notifyReceiptUpdate: jest.fn(),
      notifyUnreadUpdate: notifyUnreadUpdateMock,
      notifyConversationUpdated: notifyConversationUpdatedMock,
      notifyViewOnceConsumed: jest.fn(),
    };
    const pushAlertService: jest.Mocked<IChatPushAlertService> = {
      dispatchNewMessageAlert: dispatchPushAlertMock,
    };
    const mediaStorage: jest.Mocked<IChatMediaStorageService> = {
      uploadChatImage: jest.fn(),
      presignChatImage: jest.fn(),
      deleteChatImage: jest.fn(),
    };

    const dispatchService = new ChatMessageDispatchService(
      conversationRepo,
      messageRepo,
      eligibilityService,
      rateLimiter,
      rateLimitConfig,
      presenceService,
      realtimeNotifier,
      pushAlertService,
      mediaStorage,
    );

    return {
      createMessageMock,
      recordLatestMock,
      isUserOnlineMock,
      notifyNewMessageMock,
      notifyConversationUpdatedMock,
      notifyUnreadUpdateMock,
      dispatchPushAlertMock,
      listener: new PriorityIntroSentChatListener(conversationRepo, dispatchService),
    };
  };

  it('creates request message and dispatches push alert when recipient is offline', async () => {
    const conv = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    const { listener, createMessageMock, recordLatestMock, dispatchPushAlertMock } = createDeps(conv);

    await listener.handle(new PriorityIntroSentDomainEvent('intro-1', 'user-1', 'user-2', 'Hi there!', new Date()));

    expect(createMessageMock).toHaveBeenCalledTimes(1);
    expect(recordLatestMock).toHaveBeenCalledTimes(1);
    expect(dispatchPushAlertMock).toHaveBeenCalledWith(
      expect.objectContaining({ recipientId: 'user-2', conversationId: 'conv-req-1' }),
    );
  });

  it('emits realtime socket updates when recipient is online', async () => {
    const conv = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    const {
      listener,
      isUserOnlineMock,
      notifyNewMessageMock,
      notifyConversationUpdatedMock,
      notifyUnreadUpdateMock,
      dispatchPushAlertMock,
    } = createDeps(conv);
    isUserOnlineMock.mockResolvedValue(true);

    await listener.handle(new PriorityIntroSentDomainEvent('intro-1', 'user-1', 'user-2', 'Hi there!', new Date()));

    expect(notifyNewMessageMock).toHaveBeenCalledTimes(1);
    expect(notifyConversationUpdatedMock).toHaveBeenCalledWith(
      'user-2',
      expect.objectContaining({ conversationId: 'conv-req-1', status: ConversationStatus.REQUEST }),
    );
    expect(notifyUnreadUpdateMock).toHaveBeenCalledWith('user-2', {
      conversationId: 'conv-req-1',
      totalUnreadCount: 1,
    });
    expect(dispatchPushAlertMock).not.toHaveBeenCalled();
  });

  it('skips creating message if conversation was already declined', async () => {
    const conv = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    conv.declineRequest('user-2');
    const { listener, createMessageMock } = createDeps(conv);

    await listener.handle(new PriorityIntroSentDomainEvent('intro-1', 'user-1', 'user-2', 'Hi again', new Date()));

    expect(createMessageMock).not.toHaveBeenCalled();
  });
});
