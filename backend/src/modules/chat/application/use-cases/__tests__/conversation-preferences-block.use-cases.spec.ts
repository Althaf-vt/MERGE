import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { IMediaFacade } from '../../../../users/application/interfaces/media-facade.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatRealtimeNotifier } from '../../interfaces/chat-realtime-notifier.interface';
import { ConversationPreferenceService } from '../../services/conversation-preference.service';
import { BlockChatParticipantUseCase } from '../block-chat-participant.use-case';
import { SetConversationHiddenUseCase } from '../set-conversation-hidden.use-case';
import { SetConversationMutedUseCase } from '../set-conversation-muted.use-case';

describe('ConversationPreferencesAndBlockUseCases', () => {
  const createDeps = (conversation: ChatConversation) => {
    const setParticipantHiddenMock = jest.fn();
    const setParticipantMutedMock = jest.fn();
    const blockUserMock = jest.fn().mockResolvedValue(undefined);
    const notifyConversationUpdatedMock = jest.fn();

    const conversationRepo: jest.Mocked<IChatConversationRepository> = {
      findById: jest.fn().mockResolvedValue(conversation),
      findByParticipantPair: jest.fn(),
      findOrCreateDirect: jest.fn(),
      findOrCreateMessageRequest: jest.fn(),
      findUserConversationsPaginated: jest.fn(),
      recordLatestMessageAndIncrementUnread: jest.fn(),
      markLastMessageStatusIfMatches: jest.fn(),
      resetUnreadCount: jest.fn(),
      sumUnreadCountsForUser: jest.fn(),
      acceptMessageRequest: jest.fn(),
      declineMessageRequest: jest.fn(),
      declinePendingRequestBetween: jest.fn(),
      setParticipantHidden: setParticipantHiddenMock,
      setParticipantMuted: setParticipantMutedMock,
    };
    const publicProfileFacade: jest.Mocked<IPublicProfileFacade> = {
      isProfileInteractable: jest.fn(),
      isBlockedBetween: jest.fn(),
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn().mockResolvedValue(new Map()),
      blockUser: blockUserMock,
    };
    const mediaFacade: jest.Mocked<IMediaFacade> = {
      getPresignedMediaUrl: jest.fn().mockResolvedValue(null),
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: jest.fn(),
      notifyReceiptUpdate: jest.fn(),
      notifyUnreadUpdate: jest.fn(),
      notifyConversationUpdated: notifyConversationUpdatedMock,
      notifyViewOnceConsumed: jest.fn(),
    };
    const preferenceService = new ConversationPreferenceService(
      conversationRepo,
      publicProfileFacade,
      mediaFacade,
      realtimeNotifier,
    );

    return {
      setParticipantHiddenMock,
      setParticipantMutedMock,
      blockUserMock,
      notifyConversationUpdatedMock,
      hideUseCase: new SetConversationHiddenUseCase(conversationRepo, preferenceService),
      muteUseCase: new SetConversationMutedUseCase(conversationRepo, preferenceService),
      blockUseCase: new BlockChatParticipantUseCase(conversationRepo, publicProfileFacade),
    };
  };

  it('hides and unhides a conversation per user and emits conversation_updated', async () => {
    const conv = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const hiddenConv = ChatConversation.reconstitute({ ...conv.toJSON() });
    hiddenConv.hideForUser('user-1');

    const { hideUseCase, setParticipantHiddenMock, notifyConversationUpdatedMock } = createDeps(conv);
    setParticipantHiddenMock.mockResolvedValue(hiddenConv);

    const preview = await hideUseCase.execute('user-1', 'conv-1', true);

    expect(setParticipantHiddenMock).toHaveBeenCalledWith('conv-1', 'user-1', true, expect.any(Date));
    expect(preview.isHidden).toBe(true);
    expect(notifyConversationUpdatedMock).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ conversationId: 'conv-1' }),
    );
  });

  it('mutes and unmutes a conversation per user', async () => {
    const conv = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const mutedConv = ChatConversation.reconstitute({ ...conv.toJSON() });
    mutedConv.muteForUser('user-2');

    const { muteUseCase, setParticipantMutedMock } = createDeps(conv);
    setParticipantMutedMock.mockResolvedValue(mutedConv);

    const preview = await muteUseCase.execute('user-2', 'conv-1', true);

    expect(setParticipantMutedMock).toHaveBeenCalledWith('conv-1', 'user-2', true, expect.any(Date));
    expect(preview.isMuted).toBe(true);
  });

  it('delegates chat block action to PublicProfileFacade and forbids non-participants', async () => {
    const conv = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const { blockUseCase, blockUserMock } = createDeps(conv);

    await blockUseCase.execute('user-1', 'conv-1', 'HARASSMENT');
    expect(blockUserMock).toHaveBeenCalledWith('user-1', 'user-2', 'HARASSMENT');

    await expect(blockUseCase.execute('intruder', 'conv-1')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
    });
  });
});
