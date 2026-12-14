import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatMessageRepository } from '../../../domain/interfaces/chat-message-repository.interface';
import { IChatMediaStorageService } from '../../interfaces/chat-media-storage.interface';
import { ChatMediaPresignConfig } from '../../interfaces/chat-message.use-cases.interface';
import { IChatRealtimeNotifier } from '../../interfaces/chat-realtime-notifier.interface';
import { ConsumeViewOnceImageUseCase } from '../consume-view-once-image.use-case';
import { GetChatMessageMediaUrlUseCase } from '../get-chat-message-media-url.use-case';

describe('ConsumeViewOnceImageUseCase & GetChatMessageMediaUrlUseCase', () => {
  const presignConfig: ChatMediaPresignConfig = {
    imagePresignTtlSeconds: 900,
    viewOncePresignTtlSeconds: 60,
  };

  const createDeps = (message: ChatMessage) => {
    const conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const consumeViewOnceAtomicallyMock = jest.fn();
    const presignChatImageMock = jest.fn().mockResolvedValue('https://s3.example.com/short-lived');
    const notifyViewOnceConsumedMock = jest.fn();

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
      setParticipantHidden: jest.fn(),
      setParticipantMuted: jest.fn(),
    };
    const messageRepo: jest.Mocked<IChatMessageRepository> = {
      create: jest.fn(),
      findById: jest.fn().mockResolvedValue(message),
      findByClientMessageId: jest.fn(),
      findPaginatedByConversation: jest.fn(),
      markDeliveredByIds: jest.fn(),
      markAllPendingAsDeliveredForRecipient: jest.fn(),
      markConversationMessagesRead: jest.fn(),
      consumeViewOnceAtomically: consumeViewOnceAtomicallyMock,
    };
    const mediaStorage: jest.Mocked<IChatMediaStorageService> = {
      uploadChatImage: jest.fn(),
      presignChatImage: presignChatImageMock,
      deleteChatImage: jest.fn(),
    };
    const realtimeNotifier: jest.Mocked<IChatRealtimeNotifier> = {
      notifyNewMessage: jest.fn(),
      notifyReceiptUpdate: jest.fn(),
      notifyUnreadUpdate: jest.fn(),
      notifyConversationUpdated: jest.fn(),
      notifyViewOnceConsumed: notifyViewOnceConsumedMock,
    };

    return {
      consumeViewOnceAtomicallyMock,
      presignChatImageMock,
      notifyViewOnceConsumedMock,
      consumeUseCase: new ConsumeViewOnceImageUseCase(
        conversationRepo,
        messageRepo,
        mediaStorage,
        presignConfig,
        realtimeNotifier,
      ),
      getMediaUseCase: new GetChatMessageMediaUrlUseCase(conversationRepo, messageRepo, mediaStorage, presignConfig),
    };
  };

  it('atomically consumes view-once image for recipient, returns 60s URL, and notifies both users', async () => {
    const viewOnce = ChatMessage.createImage({
      id: 'msg-vo-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      mediaKey: 'chat-media/conv-1/secret.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 2048,
      isViewOnce: true,
    });
    const consumedCopy = ChatMessage.reconstitute({
      ...viewOnce.toJSON(),
      viewOnceConsumedAt: new Date('2026-12-14T11:25:00.000Z'),
      viewOnceConsumedBy: 'user-2',
    });

    const { consumeUseCase, consumeViewOnceAtomicallyMock, presignChatImageMock, notifyViewOnceConsumedMock } =
      createDeps(viewOnce);
    consumeViewOnceAtomicallyMock.mockResolvedValue(consumedCopy);

    const result = await consumeUseCase.execute('user-2', 'conv-1', 'msg-vo-1');

    expect(consumeViewOnceAtomicallyMock).toHaveBeenCalledWith('msg-vo-1', 'user-2', expect.any(Date));
    expect(presignChatImageMock).toHaveBeenCalledWith('chat-media/conv-1/secret.jpg', 60);
    expect(notifyViewOnceConsumedMock).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      messageId: 'msg-vo-1',
      mediaUrl: 'https://s3.example.com/short-lived',
      isViewOnce: true,
      consumedAt: consumedCopy.viewOnceConsumedAt,
      expiresInSeconds: 60,
    });
  });

  it('rejects concurrent double-consume with CONFLICT when atomic lock returns null', async () => {
    const viewOnce = ChatMessage.createImage({
      id: 'msg-vo-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      mediaKey: 'chat-media/conv-1/secret.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 2048,
      isViewOnce: true,
    });
    const { consumeUseCase, consumeViewOnceAtomicallyMock, presignChatImageMock } = createDeps(viewOnce);
    consumeViewOnceAtomicallyMock.mockResolvedValue(null);

    await expect(consumeUseCase.execute('user-2', 'conv-1', 'msg-vo-1')).rejects.toMatchObject({
      code: ErrorCode.CONFLICT,
    });
    expect(presignChatImageMock).not.toHaveBeenCalled();
  });

  it('forbids direct presign endpoint on VIEW_ONCE_IMAGE messages', async () => {
    const viewOnce = ChatMessage.createImage({
      id: 'msg-vo-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      mediaKey: 'chat-media/conv-1/secret.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 2048,
      isViewOnce: true,
    });
    const { getMediaUseCase } = createDeps(viewOnce);

    await expect(getMediaUseCase.execute('user-2', 'conv-1', 'msg-vo-1')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
    });
  });
});
