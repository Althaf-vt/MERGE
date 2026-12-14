import { IMediaFacade } from '../../../../users/application/interfaces/media-facade.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { IChatMediaStorageService } from '../../interfaces/chat-media-storage.interface';
import { ChatConversationDtoMapper } from '../chat-conversation-dto.mapper';
import { ChatMessageDtoMapper } from '../chat-message-dto.mapper';

describe('ChatDtoMappers', () => {
  it('hydrates IMAGE mediaUrl while keeping VIEW_ONCE_IMAGE mediaUrl null', async () => {
    const presignChatImageMock = jest.fn().mockResolvedValue('https://s3.example.com/normal.jpg');
    const mediaStorage: jest.Mocked<IChatMediaStorageService> = {
      uploadChatImage: jest.fn(),
      presignChatImage: presignChatImageMock,
      deleteChatImage: jest.fn(),
    };

    const normalImage = ChatMessage.createImage({
      id: 'msg-1',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      mediaKey: 'chat-media/conv-1/normal.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 1024,
      isViewOnce: false,
    });
    const viewOnceImage = ChatMessage.createImage({
      id: 'msg-2',
      conversationId: 'conv-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      mediaKey: 'chat-media/conv-1/secret.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 2048,
      isViewOnce: true,
    });

    const dtos = await ChatMessageDtoMapper.toHydratedResponseDtoList([normalImage, viewOnceImage], mediaStorage);

    expect(presignChatImageMock).toHaveBeenCalledTimes(1);
    expect(presignChatImageMock).toHaveBeenCalledWith('chat-media/conv-1/normal.jpg');
    expect(dtos[0].mediaUrl).toBe('https://s3.example.com/normal.jpg');
    expect(dtos[1].mediaUrl).toBeNull();
    expect(dtos[1].isViewOnce).toBe(true);
  });

  it('maps isMuted, isHidden, isBlocked, and request actors on ChatConversationPreviewDto', async () => {
    const conversation = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    conversation.muteForUser('user-2');
    conversation.hideForUser('user-2');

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

    const dto = await ChatConversationDtoMapper.toHydratedPreviewDto(
      conversation,
      'user-2',
      publicProfileFacade,
      mediaFacade,
      new Set(['user-1']),
    );

    expect(dto.requestInitiatorId).toBe('user-1');
    expect(dto.requestRecipientId).toBe('user-2');
    expect(dto.isMuted).toBe(true);
    expect(dto.isHidden).toBe(true);
    expect(dto.isBlocked).toBe(true);
  });
});
