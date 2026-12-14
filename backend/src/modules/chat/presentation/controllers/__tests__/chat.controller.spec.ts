import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { RESPONSE_MESSAGES } from '../../../../../shared/presentation/constants/response-messages.constant';
import { IceServerDto } from '../../../application/dtos/chat-call.dto';
import { ChatConversationPreviewDto } from '../../../application/dtos/chat-conversation.dto';
import { ChatMediaPresignResponseDto, ChatMessageResponseDto } from '../../../application/dtos/chat-message.dto';
import { IGetIceServersUseCase } from '../../../application/interfaces/chat-call.use-cases.interface';
import {
  IAcceptMessageRequestUseCase,
  IBlockChatParticipantUseCase,
  IDeclineMessageRequestUseCase,
  IEnsureDirectConversationUseCase,
  IGetConversationPreviewsUseCase,
  IGetUnreadCountUseCase,
  ISetConversationHiddenUseCase,
  ISetConversationMutedUseCase,
} from '../../../application/interfaces/chat-conversation.use-cases.interface';
import {
  IConsumeViewOnceImageUseCase,
  IGetChatMessageMediaUrlUseCase,
  IGetConversationMessagesUseCase,
  IMarkConversationReadUseCase,
  ISendChatImageUseCase,
} from '../../../application/interfaces/chat-message.use-cases.interface';
import { ChatController } from '../chat.controller';

describe('ChatController', () => {
  const req = { user: { userId: 'user-1' } } as unknown as AuthenticatedRequest;

  const createController = () => {
    const getPreviews: jest.Mocked<IGetConversationPreviewsUseCase> = { execute: jest.fn() };
    const ensureDirect: jest.Mocked<IEnsureDirectConversationUseCase> = { execute: jest.fn() };
    const getMessages: jest.Mocked<IGetConversationMessagesUseCase> = { execute: jest.fn() };
    const markRead: jest.Mocked<IMarkConversationReadUseCase> = { execute: jest.fn() };
    const getUnreadCount: jest.Mocked<IGetUnreadCountUseCase> = { execute: jest.fn() };
    const sendImageExecuteMock = jest.fn();
    const getMediaUrlExecuteMock = jest.fn();
    const consumeViewOnceExecuteMock = jest.fn();
    const acceptRequestExecuteMock = jest.fn();
    const declineRequestExecuteMock = jest.fn();
    const setHiddenExecuteMock = jest.fn();
    const setMutedExecuteMock = jest.fn();
    const blockExecuteMock = jest.fn();
    const getIceServersExecuteMock = jest.fn<IceServerDto[], []>();

    const sendImage: jest.Mocked<ISendChatImageUseCase> = { execute: sendImageExecuteMock };
    const getMediaUrl: jest.Mocked<IGetChatMessageMediaUrlUseCase> = { execute: getMediaUrlExecuteMock };
    const consumeViewOnce: jest.Mocked<IConsumeViewOnceImageUseCase> = { execute: consumeViewOnceExecuteMock };
    const acceptRequest: jest.Mocked<IAcceptMessageRequestUseCase> = { execute: acceptRequestExecuteMock };
    const declineRequest: jest.Mocked<IDeclineMessageRequestUseCase> = { execute: declineRequestExecuteMock };
    const setHidden: jest.Mocked<ISetConversationHiddenUseCase> = { execute: setHiddenExecuteMock };
    const setMuted: jest.Mocked<ISetConversationMutedUseCase> = { execute: setMutedExecuteMock };
    const blockParticipant: jest.Mocked<IBlockChatParticipantUseCase> = { execute: blockExecuteMock };
    const getIceServers: jest.Mocked<IGetIceServersUseCase> = { execute: getIceServersExecuteMock };

    return {
      sendImageExecuteMock,
      getMediaUrlExecuteMock,
      consumeViewOnceExecuteMock,
      acceptRequestExecuteMock,
      declineRequestExecuteMock,
      setHiddenExecuteMock,
      setMutedExecuteMock,
      blockExecuteMock,
      getIceServersExecuteMock,
      controller: new ChatController(
        getPreviews,
        ensureDirect,
        getMessages,
        markRead,
        getUnreadCount,
        sendImage,
        getMediaUrl,
        consumeViewOnce,
        acceptRequest,
        declineRequest,
        setHidden,
        setMuted,
        blockParticipant,
        getIceServers,
      ),
    };
  };

  it('delegates image upload, media presign, and view-once consume with ApiResponse wrapping', async () => {
    const { controller, sendImageExecuteMock, getMediaUrlExecuteMock, consumeViewOnceExecuteMock } = createController();
    const messageDto = { id: 'msg-1' } as unknown as ChatMessageResponseDto;
    const presignDto = { messageId: 'msg-1', mediaUrl: 'https://s3/url' } as unknown as ChatMediaPresignResponseDto;

    sendImageExecuteMock.mockResolvedValue(messageDto);
    getMediaUrlExecuteMock.mockResolvedValue(presignDto);
    consumeViewOnceExecuteMock.mockResolvedValue(presignDto);

    const file = { buffer: Buffer.from([1, 2, 3]) } as unknown as Express.Multer.File;
    const uploadRes = await controller.sendImage(req, 'conv-1', file, { isViewOnce: true });
    expect(sendImageExecuteMock).toHaveBeenCalledWith('user-1', 'conv-1', file.buffer, { isViewOnce: true });
    expect(uploadRes.message).toBe(RESPONSE_MESSAGES.CHAT.IMAGE_SENT);

    const mediaRes = await controller.getMessageMediaUrl(req, 'conv-1', 'msg-1');
    expect(mediaRes.message).toBe(RESPONSE_MESSAGES.CHAT.MEDIA_PRESIGNED);

    const viewOnceRes = await controller.consumeViewOnceImage(req, 'conv-1', 'msg-1');
    expect(viewOnceRes.message).toBe(RESPONSE_MESSAGES.CHAT.VIEW_ONCE_CONSUMED);
  });

  it('delegates request accept/decline, hide/unhide, mute/unmute, and block actions', async () => {
    const {
      controller,
      acceptRequestExecuteMock,
      declineRequestExecuteMock,
      setHiddenExecuteMock,
      setMutedExecuteMock,
      blockExecuteMock,
    } = createController();
    const previewDto = { id: 'conv-1' } as unknown as ChatConversationPreviewDto;

    acceptRequestExecuteMock.mockResolvedValue(previewDto);
    setHiddenExecuteMock.mockResolvedValue(previewDto);
    setMutedExecuteMock.mockResolvedValue(previewDto);

    expect((await controller.acceptMessageRequest(req, 'conv-1')).message).toBe(
      RESPONSE_MESSAGES.CHAT.REQUEST_ACCEPTED,
    );
    expect((await controller.declineMessageRequest(req, 'conv-1')).message).toBe(
      RESPONSE_MESSAGES.CHAT.REQUEST_DECLINED,
    );
    expect(declineRequestExecuteMock).toHaveBeenCalledWith('user-1', 'conv-1');

    expect((await controller.hideConversation(req, 'conv-1')).message).toBe(RESPONSE_MESSAGES.CHAT.CONVERSATION_HIDDEN);
    expect(setHiddenExecuteMock).toHaveBeenCalledWith('user-1', 'conv-1', true);
    expect((await controller.unhideConversation(req, 'conv-1')).message).toBe(
      RESPONSE_MESSAGES.CHAT.CONVERSATION_UNHIDDEN,
    );
    expect(setHiddenExecuteMock).toHaveBeenCalledWith('user-1', 'conv-1', false);

    expect((await controller.muteConversation(req, 'conv-1')).message).toBe(RESPONSE_MESSAGES.CHAT.CONVERSATION_MUTED);
    expect(setMutedExecuteMock).toHaveBeenCalledWith('user-1', 'conv-1', true);
    expect((await controller.unmuteConversation(req, 'conv-1')).message).toBe(
      RESPONSE_MESSAGES.CHAT.CONVERSATION_UNMUTED,
    );
    expect(setMutedExecuteMock).toHaveBeenCalledWith('user-1', 'conv-1', false);

    expect((await controller.blockParticipant(req, 'conv-1', { reason: 'HARASSMENT' })).message).toBe(
      RESPONSE_MESSAGES.CHAT.PARTICIPANT_BLOCKED,
    );
    expect(blockExecuteMock).toHaveBeenCalledWith('user-1', 'conv-1', 'HARASSMENT');
  });

  it('returns configured WebRTC ICE servers with ApiResponse wrapping', () => {
    const { controller, getIceServersExecuteMock } = createController();
    const servers: IceServerDto[] = [{ urls: ['stun:stun.l.google.com:19302'] }];
    getIceServersExecuteMock.mockReturnValue(servers);

    const response = controller.getIceServers();
    expect(getIceServersExecuteMock).toHaveBeenCalledTimes(1);
    expect(response.message).toBe(RESPONSE_MESSAGES.CHAT.ICE_SERVERS_FETCHED);
    expect(response.data).toEqual(servers);
  });
});
