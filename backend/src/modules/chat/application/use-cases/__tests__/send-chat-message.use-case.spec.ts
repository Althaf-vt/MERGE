import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../../domain/constants/chat-error-messages.constant';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { MessageDeliveryStatus } from '../../../domain/enums/chat.enums';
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
import { SendChatMessageUseCase } from '../send-chat-message.use-case';

describe('SendChatMessageUseCase', () => {
  let conversation: ChatConversation;
  let createMessageMock: jest.Mock<Promise<ChatMessage>, [ChatMessage]>;
  let findByClientMessageIdMock: jest.Mock<Promise<ChatMessage | null>, [string, string, string]>;
  let ensureUsersCanChatMock: jest.Mock<Promise<void>, [string, string]>;
  let consumeRateLimitMock: jest.Mock;
  let isUserOnlineMock: jest.Mock<Promise<boolean>, [string]>;
  let notifyNewMessageMock: jest.Mock;
  let notifyReceiptUpdateMock: jest.Mock;
  let notifyUnreadUpdateMock: jest.Mock;
  let dispatchPushAlertMock: jest.Mock<Promise<void>, [unknown]>;
  let useCase: SendChatMessageUseCase;

  const rateLimitConfig: ChatRateLimitConfig = { maxMessages: 30, windowSeconds: 60 };

  beforeEach(() => {
    conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });

    createMessageMock = jest
      .fn<Promise<ChatMessage>, [ChatMessage]>()
      .mockImplementation((msg) => Promise.resolve(ChatMessage.reconstitute({ ...msg.toJSON(), id: 'msg-1' })));
    findByClientMessageIdMock = jest
      .fn<Promise<ChatMessage | null>, [string, string, string]>()
      .mockResolvedValue(null);
    ensureUsersCanChatMock = jest.fn<Promise<void>, [string, string]>().mockResolvedValue(undefined);
    consumeRateLimitMock = jest.fn().mockResolvedValue({ allowed: true, remaining: 29, retryAfterSeconds: 0 });
    isUserOnlineMock = jest.fn<Promise<boolean>, [string]>().mockResolvedValue(false);
    notifyNewMessageMock = jest.fn();
    notifyReceiptUpdateMock = jest.fn();
    notifyUnreadUpdateMock = jest.fn();
    dispatchPushAlertMock = jest.fn<Promise<void>, [unknown]>().mockResolvedValue(undefined);

    const conversationRepo: jest.Mocked<IChatConversationRepository> = {
      findById: jest.fn().mockResolvedValue(conversation),
      findByParticipantPair: jest.fn(),
      findOrCreateDirect: jest.fn(),
      findOrCreateMessageRequest: jest.fn(),
      findUserConversationsPaginated: jest.fn(),
      recordLatestMessageAndIncrementUnread: jest.fn().mockResolvedValue(conversation),
      markLastMessageStatusIfMatches: jest.fn().mockResolvedValue(undefined),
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
      findByClientMessageId: findByClientMessageIdMock,
      findPaginatedByConversation: jest.fn(),
      markDeliveredByIds: jest.fn().mockResolvedValue({ updatedCount: 1, messageIds: ['msg-1'] }),
      markAllPendingAsDeliveredForRecipient: jest.fn(),
      markConversationMessagesRead: jest.fn(),
      consumeViewOnceAtomically: jest.fn(),
    };
    const eligibilityService: jest.Mocked<IChatParticipantEligibilityService> = {
      ensureUsersCanChat: ensureUsersCanChatMock,
    };
    const rateLimiter: jest.Mocked<IChatRateLimiter> = {
      consume: consumeRateLimitMock,
    };
    const presenceService: jest.Mocked<IChatPresenceService> = {
      registerSocket: jest.fn(),
      unregisterSocket: jest.fn(),
      refreshPresence: jest.fn(),
      isUserOnline: isUserOnlineMock,
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: notifyNewMessageMock,
      notifyReceiptUpdate: notifyReceiptUpdateMock,
      notifyUnreadUpdate: notifyUnreadUpdateMock,
      notifyConversationUpdated: jest.fn(),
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
    useCase = new SendChatMessageUseCase(dispatchService);
  });

  it('delivers online messages as DELIVERED with socket notifications and skips push alert', async () => {
    isUserOnlineMock.mockResolvedValue(true);

    const result = await useCase.execute('user-1', {
      conversationId: 'conv-1',
      body: 'Hey!',
      clientMessageId: 'cid-1',
    });

    expect(result.deliveryStatus).toBe(MessageDeliveryStatus.DELIVERED);
    expect(notifyNewMessageMock).toHaveBeenCalledWith('user-2', expect.objectContaining({ id: 'msg-1' }));
    expect(notifyReceiptUpdateMock).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ deliveryStatus: MessageDeliveryStatus.DELIVERED }),
    );
    expect(notifyUnreadUpdateMock).toHaveBeenCalledWith('user-2', {
      conversationId: 'conv-1',
      totalUnreadCount: 1,
    });
    expect(dispatchPushAlertMock).not.toHaveBeenCalled();
  });

  it('dispatches push alert for offline recipients and leaves message as SENT', async () => {
    isUserOnlineMock.mockResolvedValue(false);

    const result = await useCase.execute('user-1', {
      conversationId: 'conv-1',
      body: 'Offline ping',
    });

    expect(result.deliveryStatus).toBe(MessageDeliveryStatus.SENT);
    expect(dispatchPushAlertMock).toHaveBeenCalledWith(
      expect.objectContaining({ recipientId: 'user-2', conversationId: 'conv-1', messageId: 'msg-1' }),
    );
    expect(notifyNewMessageMock).not.toHaveBeenCalled();
  });

  it('suppresses offline push alert when recipient muted the conversation', async () => {
    isUserOnlineMock.mockResolvedValue(false);
    conversation.muteForUser('user-2');

    const result = await useCase.execute('user-1', {
      conversationId: 'conv-1',
      body: 'Muted ping',
    });

    expect(result.deliveryStatus).toBe(MessageDeliveryStatus.SENT);
    expect(dispatchPushAlertMock).not.toHaveBeenCalled();
  });

  it('returns existing message idempotently when clientMessageId already exists', async () => {
    const existing = ChatMessage.createText({
      id: 'msg-existing',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      body: 'Duplicate',
      clientMessageId: 'cid-dup',
    });
    findByClientMessageIdMock.mockResolvedValue(existing);

    const result = await useCase.execute('user-1', {
      conversationId: 'conv-1',
      body: 'Duplicate',
      clientMessageId: 'cid-dup',
    });

    expect(result.id).toBe('msg-existing');
    expect(createMessageMock).not.toHaveBeenCalled();
  });

  it('throws RATE_LIMIT_EXCEEDED when rate limiter rejects the message', async () => {
    consumeRateLimitMock.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSeconds: 30 });

    await expect(useCase.execute('user-1', { conversationId: 'conv-1', body: 'Too fast' })).rejects.toMatchObject({
      code: ErrorCode.RATE_LIMIT_EXCEEDED,
    });
  });

  it('rejects messaging when eligibility check fails', async () => {
    ensureUsersCanChatMock.mockRejectedValue(
      new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.USERS_NOT_MATCHED),
    );

    await expect(useCase.execute('user-1', { conversationId: 'conv-1', body: 'Blocked' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
    });
  });
});
