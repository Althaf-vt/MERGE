import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IConnectionsFacade } from '../../../../connections/application/interfaces/connections-facade.interface';
import { IMediaFacade } from '../../../../users/application/interfaces/media-facade.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ConversationStatus } from '../../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatRealtimeNotifier } from '../../interfaces/chat-realtime-notifier.interface';
import { AcceptMessageRequestUseCase } from '../accept-message-request.use-case';
import { DeclineMessageRequestUseCase } from '../decline-message-request.use-case';

describe('MessageRequestsUseCases', () => {
  const createDeps = (conversation: ChatConversation) => {
    const acceptMessageRequestMock = jest.fn();
    const declineMessageRequestMock = jest.fn();
    const sumUnreadCountsForUserMock = jest.fn().mockResolvedValue(0);
    const ensureAcceptedConnectionMock = jest.fn().mockResolvedValue(undefined);
    const declinePendingConnectionMock = jest.fn().mockResolvedValue(undefined);
    const notifyConversationUpdatedMock = jest.fn();
    const notifyUnreadUpdateMock = jest.fn();

    const conversationRepo: jest.Mocked<IChatConversationRepository> = {
      findById: jest.fn().mockResolvedValue(conversation),
      findByParticipantPair: jest.fn(),
      findOrCreateDirect: jest.fn(),
      findOrCreateMessageRequest: jest.fn(),
      findUserConversationsPaginated: jest.fn(),
      recordLatestMessageAndIncrementUnread: jest.fn(),
      markLastMessageStatusIfMatches: jest.fn(),
      resetUnreadCount: jest.fn(),
      sumUnreadCountsForUser: sumUnreadCountsForUserMock,
      acceptMessageRequest: acceptMessageRequestMock,
      declineMessageRequest: declineMessageRequestMock,
      declinePendingRequestBetween: jest.fn(),
      setParticipantHidden: jest.fn(),
      setParticipantMuted: jest.fn(),
    };
    const connectionsFacade: jest.Mocked<IConnectionsFacade> = {
      getInteractedUserIds: jest.fn(),
      areUsersMatched: jest.fn(),
      ensureAcceptedConnection: ensureAcceptedConnectionMock,
      declinePendingConnection: declinePendingConnectionMock,
    };
    const publicProfileFacade: jest.Mocked<IPublicProfileFacade> = {
      isProfileInteractable: jest.fn(),
      isBlockedBetween: jest.fn(),
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn().mockResolvedValue(new Map()),
      blockUser: jest.fn(),
    };
    const mediaFacade: jest.Mocked<IMediaFacade> = {
      getPresignedMediaUrl: jest.fn().mockResolvedValue(null),
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: jest.fn(),
      notifyReceiptUpdate: jest.fn(),
      notifyUnreadUpdate: notifyUnreadUpdateMock,
      notifyConversationUpdated: notifyConversationUpdatedMock,
      notifyViewOnceConsumed: jest.fn(),
    };

    return {
      acceptMessageRequestMock,
      declineMessageRequestMock,
      ensureAcceptedConnectionMock,
      declinePendingConnectionMock,
      notifyConversationUpdatedMock,
      notifyUnreadUpdateMock,
      acceptUseCase: new AcceptMessageRequestUseCase(
        conversationRepo,
        connectionsFacade,
        publicProfileFacade,
        mediaFacade,
        realtimeNotifier,
      ),
      declineUseCase: new DeclineMessageRequestUseCase(conversationRepo, connectionsFacade, realtimeNotifier),
    };
  };

  it('accepts a message request, establishes connection match, and notifies both users', async () => {
    const requestConv = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    const acceptedConv = ChatConversation.reconstitute({
      ...requestConv.toJSON(),
      status: ConversationStatus.ACTIVE,
    });

    const { acceptUseCase, acceptMessageRequestMock, ensureAcceptedConnectionMock, notifyConversationUpdatedMock } =
      createDeps(requestConv);
    acceptMessageRequestMock.mockResolvedValue(acceptedConv);

    const preview = await acceptUseCase.execute('user-2', 'conv-req-1');

    expect(preview.status).toBe(ConversationStatus.ACTIVE);
    expect(ensureAcceptedConnectionMock).toHaveBeenCalledWith('user-1', 'user-2');
    expect(notifyConversationUpdatedMock).toHaveBeenCalledTimes(2);
  });

  it('forbids the initiator from accepting their own message request', async () => {
    const requestConv = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    const { acceptUseCase, acceptMessageRequestMock } = createDeps(requestConv);

    await expect(acceptUseCase.execute('user-1', 'conv-req-1')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
    });
    expect(acceptMessageRequestMock).not.toHaveBeenCalled();
  });

  it('declines a message request, declines pending connection, and updates unread/conversation state', async () => {
    const requestConv = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    const declinedConv = ChatConversation.reconstitute({
      ...requestConv.toJSON(),
      status: ConversationStatus.DECLINED,
    });

    const {
      declineUseCase,
      declineMessageRequestMock,
      declinePendingConnectionMock,
      notifyUnreadUpdateMock,
      notifyConversationUpdatedMock,
    } = createDeps(requestConv);
    declineMessageRequestMock.mockResolvedValue(declinedConv);

    await declineUseCase.execute('user-2', 'conv-req-1');

    expect(declinePendingConnectionMock).toHaveBeenCalledWith('user-1', 'user-2');
    expect(notifyUnreadUpdateMock).toHaveBeenCalledWith('user-2', {
      conversationId: 'conv-req-1',
      totalUnreadCount: 0,
    });
    expect(notifyConversationUpdatedMock).toHaveBeenCalledWith('user-2', {
      conversationId: 'conv-req-1',
      status: ConversationStatus.DECLINED,
      updatedAt: declinedConv.updatedAt,
    });
  });
});
