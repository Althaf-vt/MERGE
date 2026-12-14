import { CHAT_POLICY } from '../../../domain/constants/chat.constants';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { MessageType } from '../../../domain/enums/chat.enums';
import { IChatMediaStorageService } from '../../interfaces/chat-media-storage.interface';
import { IChatMessageDispatchService } from '../../interfaces/chat-message-dispatch.service.interface';
import { SendChatImageUseCase } from '../send-chat-image.use-case';

describe('SendChatImageUseCase', () => {
  const createDeps = () => {
    const conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const prepareActiveSendContextMock = jest.fn().mockResolvedValue({
      conversation,
      recipientId: 'user-2',
      existingMessage: null,
    });
    const persistAndDispatchMock = jest.fn((_conv: ChatConversation, message: ChatMessage) =>
      Promise.resolve({
        id: 'msg-img-1',
        conversationId: message.conversationId,
        senderId: message.senderId,
        recipientId: message.recipientId,
        type: message.type,
        body: message.body,
        deliveryStatus: message.deliveryStatus,
        clientMessageId: message.clientMessageId,
        mediaUrl: message.isViewOnce ? null : 'https://s3.example.com/presigned.jpg',
        mediaMimeType: message.mediaMimeType,
        mediaSizeBytes: message.mediaSizeBytes,
        isViewOnce: message.isViewOnce,
        viewOnceConsumedAt: null,
        deliveredAt: null,
        readAt: null,
        createdAt: message.createdAt,
      }),
    );
    const uploadChatImageMock = jest.fn().mockResolvedValue({
      key: 'chat-media/conv-1/photo.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 1024,
    });

    const dispatchService: jest.Mocked<IChatMessageDispatchService> = {
      prepareActiveSendContext: prepareActiveSendContextMock,
      persistAndDispatch: persistAndDispatchMock,
    };
    const mediaStorage: jest.Mocked<IChatMediaStorageService> = {
      uploadChatImage: uploadChatImageMock,
      presignChatImage: jest.fn(),
      deleteChatImage: jest.fn(),
    };

    return {
      prepareActiveSendContextMock,
      persistAndDispatchMock,
      uploadChatImageMock,
      useCase: new SendChatImageUseCase(dispatchService, mediaStorage),
    };
  };

  it('uploads normal image to private S3 and dispatches with IMAGE preview label', async () => {
    const { useCase, uploadChatImageMock, persistAndDispatchMock } = createDeps();
    const buffer = Buffer.from([0xff, 0xd8, 0xff]);

    const result = await useCase.execute('user-1', 'conv-1', buffer, { isViewOnce: false });

    expect(uploadChatImageMock).toHaveBeenCalledWith('conv-1', buffer);
    expect(persistAndDispatchMock).toHaveBeenCalledTimes(1);
    const [, message, preview] = persistAndDispatchMock.mock.calls[0];
    expect(message.type).toBe(MessageType.IMAGE);
    expect(preview).toBe(CHAT_POLICY.IMAGE_PREVIEW_LABEL);
    expect(result.mediaUrl).toBe('https://s3.example.com/presigned.jpg');
  });

  it('uploads view-once image with VIEW_ONCE_IMAGE type and masked mediaUrl', async () => {
    const { useCase, persistAndDispatchMock } = createDeps();
    const buffer = Buffer.from([0xff, 0xd8, 0xff]);

    const result = await useCase.execute('user-1', 'conv-1', buffer, { isViewOnce: true, caption: 'Secret' });

    const [, message, preview] = persistAndDispatchMock.mock.calls[0];
    expect(message.type).toBe(MessageType.VIEW_ONCE_IMAGE);
    expect(message.isViewOnce).toBe(true);
    expect(preview).toBe(CHAT_POLICY.VIEW_ONCE_IMAGE_PREVIEW_LABEL);
    expect(result.mediaUrl).toBeNull();
  });

  it('returns idempotent existing message without uploading duplicate S3 object', async () => {
    const { useCase, prepareActiveSendContextMock, uploadChatImageMock, persistAndDispatchMock } = createDeps();
    const existing = { id: 'msg-existing' };
    prepareActiveSendContextMock.mockResolvedValue({
      conversation: ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' }),
      recipientId: 'user-2',
      existingMessage: existing,
    });

    const result = await useCase.execute('user-1', 'conv-1', Buffer.from([1]), { clientMessageId: 'cid-1' });

    expect(result).toBe(existing);
    expect(uploadChatImageMock).not.toHaveBeenCalled();
    expect(persistAndDispatchMock).not.toHaveBeenCalled();
  });
});
