import { Server } from 'socket.io';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ConversationStatus } from '../../../domain/enums/chat.enums';
import {
  IMarkConversationReadUseCase,
  IMarkMessagesDeliveredUseCase,
  IMarkPendingMessagesDeliveredUseCase,
  ISendChatMessageUseCase,
} from '../../../application/interfaces/chat-message.use-cases.interface';
import { IChatPresenceService } from '../../../application/interfaces/chat-presence.service.interface';
import {
  AuthenticatedChatUser,
  IChatSocketAuthService,
  SocketHandshakeCredentials,
} from '../../../application/interfaces/chat-socket-auth.interface';
import { CHAT_SOCKET_EVENTS, CHAT_TRANSPORT } from '../../constants/chat-transport.constant';
import { ChatAuthenticatedSocket } from '../../interfaces/chat-gateway.types';
import { ChatGateway } from '../chat.gateway';

describe('ChatGateway', () => {
  let authenticateHandshakeMock: jest.Mock<Promise<AuthenticatedChatUser>, [SocketHandshakeCredentials]>;
  let registerSocketMock: jest.Mock<Promise<void>, [string, string]>;
  let unregisterSocketMock: jest.Mock<Promise<void>, [string, string]>;
  let refreshPresenceMock: jest.Mock<Promise<void>, [string]>;
  let markPendingDeliveredMock: jest.Mock<Promise<void>, [string]>;
  let sendChatMessageMock: jest.Mock;
  let gateway: ChatGateway;

  beforeEach(() => {
    authenticateHandshakeMock = jest
      .fn<Promise<AuthenticatedChatUser>, [SocketHandshakeCredentials]>()
      .mockResolvedValue({
        userId: 'user-1',
        sessionId: 'sess-1',
        email: 'u@merge.app',
      });
    registerSocketMock = jest.fn<Promise<void>, [string, string]>().mockResolvedValue(undefined);
    unregisterSocketMock = jest.fn<Promise<void>, [string, string]>().mockResolvedValue(undefined);
    refreshPresenceMock = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);
    markPendingDeliveredMock = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);
    sendChatMessageMock = jest.fn();

    const authService: jest.Mocked<IChatSocketAuthService> = { authenticateHandshake: authenticateHandshakeMock };
    const presenceService: jest.Mocked<IChatPresenceService> = {
      registerSocket: registerSocketMock,
      unregisterSocket: unregisterSocketMock,
      refreshPresence: refreshPresenceMock,
      isUserOnline: jest.fn(),
    };
    const sendUseCase: jest.Mocked<ISendChatMessageUseCase> = { execute: sendChatMessageMock };
    const markPendingUseCase: jest.Mocked<IMarkPendingMessagesDeliveredUseCase> = {
      execute: markPendingDeliveredMock,
    };
    const markDeliveredUseCase: jest.Mocked<IMarkMessagesDeliveredUseCase> = { execute: jest.fn() };
    const markReadUseCase: jest.Mocked<IMarkConversationReadUseCase> = { execute: jest.fn() };

    gateway = new ChatGateway(
      authService,
      presenceService,
      sendUseCase,
      markPendingUseCase,
      markDeliveredUseCase,
      markReadUseCase,
    );
  });

  function createMockSocket(token?: string): {
    socket: ChatAuthenticatedSocket;
    joinMock: jest.Mock;
    emitMock: jest.Mock;
    disconnectMock: jest.Mock;
  } {
    const joinMock = jest.fn().mockResolvedValue(undefined);
    const emitMock = jest.fn();
    const disconnectMock = jest.fn();

    const socket = {
      id: 'sock-1',
      handshake: {
        auth: token ? { token } : {},
        headers: {},
      },
      data: {},
      join: joinMock,
      emit: emitMock,
      disconnect: disconnectMock,
    } as unknown as ChatAuthenticatedSocket;

    return { socket, joinMock, emitMock, disconnectMock };
  }

  it('authenticates connection, joins user room, registers presence, and flushes pending deliveries', async () => {
    const { socket, joinMock, disconnectMock } = createMockSocket('jwt-token');

    await gateway.handleConnection(socket);

    expect(socket.data.chatUser?.userId).toBe('user-1');
    expect(joinMock).toHaveBeenCalledWith(`${CHAT_TRANSPORT.USER_ROOM_PREFIX}user-1`);
    expect(registerSocketMock).toHaveBeenCalledWith('user-1', 'sock-1');
    expect(markPendingDeliveredMock).toHaveBeenCalledWith('user-1');
    expect(disconnectMock).not.toHaveBeenCalled();
  });

  it('emits chat:error and disconnects socket when handshake authentication fails', async () => {
    authenticateHandshakeMock.mockRejectedValue(new DomainException(ErrorCode.UNAUTHORIZED, 'Invalid token'));
    const { socket, emitMock, disconnectMock } = createMockSocket('bad');

    await gateway.handleConnection(socket);

    expect(emitMock).toHaveBeenCalledWith(CHAT_SOCKET_EVENTS.ERROR, {
      code: ErrorCode.UNAUTHORIZED,
      message: 'Invalid token',
    });
    expect(disconnectMock).toHaveBeenCalledWith(true);
  });

  it('unregisters presence on disconnect when socket was authenticated', async () => {
    const { socket } = createMockSocket('jwt-token');
    await gateway.handleConnection(socket);
    await gateway.handleDisconnect(socket);

    expect(unregisterSocketMock).toHaveBeenCalledWith('user-1', 'sock-1');
  });

  it('returns error ack when sending a message on an unauthenticated socket or when use case throws', async () => {
    const { socket, emitMock } = createMockSocket();

    const unauthAck = await gateway.handleSendMessage(socket, { conversationId: 'conv-1', body: 'Hi' });
    expect(unauthAck.ok).toBe(false);

    socket.data.chatUser = { userId: 'user-1', sessionId: 'sess-1', email: 'u@merge.app' };
    sendChatMessageMock.mockRejectedValue(new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, 'Slow down'));

    const errorAck = await gateway.handleSendMessage(socket, { conversationId: 'conv-1', body: 'Hi' });
    expect(errorAck).toEqual({ ok: false, error: 'Slow down' });
    expect(refreshPresenceMock).toHaveBeenCalledWith('user-1');
    expect(emitMock).toHaveBeenCalledWith(CHAT_SOCKET_EVENTS.ERROR, {
      code: ErrorCode.RATE_LIMIT_EXCEEDED,
      message: 'Slow down',
    });
  });

  it('emits conversation_updated and view_once_consumed to user rooms', () => {
    const roomEmitMock = jest.fn();
    const toMock = jest.fn().mockReturnValue({ emit: roomEmitMock });
    gateway.server = { to: toMock } as unknown as Server;

    const now = new Date('2026-12-14T11:45:00.000Z');
    gateway.notifyConversationUpdated('user-2', {
      conversationId: 'conv-1',
      status: ConversationStatus.ACTIVE,
      updatedAt: now,
    });
    gateway.notifyViewOnceConsumed('user-1', {
      conversationId: 'conv-1',
      messageId: 'msg-1',
      consumedBy: 'user-2',
      consumedAt: now,
    });

    expect(toMock).toHaveBeenCalledWith(`${CHAT_TRANSPORT.USER_ROOM_PREFIX}user-2`);
    expect(roomEmitMock).toHaveBeenCalledWith(CHAT_SOCKET_EVENTS.CONVERSATION_UPDATED, {
      conversationId: 'conv-1',
      status: ConversationStatus.ACTIVE,
      updatedAt: now,
    });
    expect(toMock).toHaveBeenCalledWith(`${CHAT_TRANSPORT.USER_ROOM_PREFIX}user-1`);
    expect(roomEmitMock).toHaveBeenCalledWith(CHAT_SOCKET_EVENTS.VIEW_ONCE_CONSUMED, {
      conversationId: 'conv-1',
      messageId: 'msg-1',
      consumedBy: 'user-2',
      consumedAt: now,
    });
  });
});
