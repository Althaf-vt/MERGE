import { Inject, Injectable, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  AckMessagesDeliveredDto,
  ChatMessageResponseDto,
  MarkConversationReadDto,
  SendChatMessageDto,
} from '../../application/dtos/chat-message.dto';
import {
  IMarkConversationReadUseCase,
  IMarkMessagesDeliveredUseCase,
  IMarkPendingMessagesDeliveredUseCase,
  ISendChatMessageUseCase,
  MARK_CONVERSATION_READ_USE_CASE,
  MARK_MESSAGES_DELIVERED_USE_CASE,
  MARK_PENDING_MESSAGES_DELIVERED_USE_CASE,
  SEND_CHAT_MESSAGE_USE_CASE,
} from '../../application/interfaces/chat-message.use-cases.interface';
import {
  CHAT_PRESENCE_SERVICE,
  IChatPresenceService,
} from '../../application/interfaces/chat-presence.service.interface';
import {
  ChatConversationUpdatedPayload,
  ChatReceiptUpdatePayload,
  ChatUnreadUpdatePayload,
  ChatViewOnceConsumedPayload,
  IChatRealtimeNotifier,
} from '../../application/interfaces/chat-realtime-notifier.interface';
import {
  CHAT_SOCKET_AUTH_SERVICE,
  IChatSocketAuthService,
} from '../../application/interfaces/chat-socket-auth.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_SOCKET_EVENTS, CHAT_TRANSPORT } from '../constants/chat-transport.constant';
import { ChatAuthenticatedSocket, ChatSocketAck } from '../interfaces/chat-gateway.types';

@WebSocketGateway({
  namespace: CHAT_TRANSPORT.SOCKET_NAMESPACE,
  cors: { origin: EnvConfig.app.frontendUrl, credentials: true },
})
@UsePipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }))
@Injectable()
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect, IChatRealtimeNotifier {
  @WebSocketServer()
  server: Server;

  private readonly _logger = new Logger(ChatGateway.name);

  constructor(
    @Inject(CHAT_SOCKET_AUTH_SERVICE) private readonly _socketAuthService: IChatSocketAuthService,
    @Inject(CHAT_PRESENCE_SERVICE) private readonly _presenceService: IChatPresenceService,
    @Inject(SEND_CHAT_MESSAGE_USE_CASE) private readonly _sendChatMessageUseCase: ISendChatMessageUseCase,
    @Inject(MARK_PENDING_MESSAGES_DELIVERED_USE_CASE)
    private readonly _markPendingDeliveredUseCase: IMarkPendingMessagesDeliveredUseCase,
    @Inject(MARK_MESSAGES_DELIVERED_USE_CASE)
    private readonly _markMessagesDeliveredUseCase: IMarkMessagesDeliveredUseCase,
    @Inject(MARK_CONVERSATION_READ_USE_CASE)
    private readonly _markConversationReadUseCase: IMarkConversationReadUseCase,
  ) {}

  async handleConnection(client: ChatAuthenticatedSocket): Promise<void> {
    try {
      const rawAuthToken: unknown = client.handshake.auth?.token;
      const user = await this._socketAuthService.authenticateHandshake({
        authToken: typeof rawAuthToken === 'string' ? rawAuthToken : undefined,
        authorizationHeader: client.handshake.headers.authorization,
      });

      client.data.chatUser = user;
      await client.join(this._userRoom(user.userId));
      await this._presenceService.registerSocket(user.userId, client.id);
      await this._markPendingDeliveredUseCase.execute(user.userId);
    } catch (error: unknown) {
      this._emitClientError(client, error);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: ChatAuthenticatedSocket): Promise<void> {
    const userId = client.data.chatUser?.userId;
    if (!userId) return;
    await this._presenceService.unregisterSocket(userId, client.id);
  }

  @SubscribeMessage(CHAT_SOCKET_EVENTS.SEND_MESSAGE)
  async handleSendMessage(
    @ConnectedSocket() client: ChatAuthenticatedSocket,
    @MessageBody() dto: SendChatMessageDto,
  ): Promise<ChatSocketAck<ChatMessageResponseDto>> {
    return this._runAuthorizedAction(client, async (userId) => {
      const message = await this._sendChatMessageUseCase.execute(userId, dto);
      return { ok: true, data: message };
    });
  }

  @SubscribeMessage(CHAT_SOCKET_EVENTS.ACK_DELIVERED)
  async handleAckDelivered(
    @ConnectedSocket() client: ChatAuthenticatedSocket,
    @MessageBody() dto: AckMessagesDeliveredDto,
  ): Promise<ChatSocketAck> {
    return this._runAuthorizedAction(client, async (userId) => {
      await this._markMessagesDeliveredUseCase.execute(userId, dto.messageIds);
      return { ok: true };
    });
  }

  @SubscribeMessage(CHAT_SOCKET_EVENTS.MARK_READ)
  async handleMarkRead(
    @ConnectedSocket() client: ChatAuthenticatedSocket,
    @MessageBody() dto: MarkConversationReadDto,
  ): Promise<ChatSocketAck> {
    return this._runAuthorizedAction(client, async (userId) => {
      await this._markConversationReadUseCase.execute(userId, dto.conversationId);
      return { ok: true };
    });
  }

  notifyNewMessage(recipientId: string, message: ChatMessageResponseDto): void {
    this._emitToUser(recipientId, CHAT_SOCKET_EVENTS.NEW_MESSAGE, message);
  }

  notifyReceiptUpdate(userId: string, payload: ChatReceiptUpdatePayload): void {
    this._emitToUser(userId, CHAT_SOCKET_EVENTS.RECEIPT_UPDATE, payload);
  }

  notifyUnreadUpdate(userId: string, payload: ChatUnreadUpdatePayload): void {
    this._emitToUser(userId, CHAT_SOCKET_EVENTS.UNREAD_UPDATE, payload);
  }

  notifyConversationUpdated(userId: string, payload: ChatConversationUpdatedPayload): void {
    this._emitToUser(userId, CHAT_SOCKET_EVENTS.CONVERSATION_UPDATED, payload);
  }

  notifyViewOnceConsumed(userId: string, payload: ChatViewOnceConsumedPayload): void {
    this._emitToUser(userId, CHAT_SOCKET_EVENTS.VIEW_ONCE_CONSUMED, payload);
  }

  private async _runAuthorizedAction<T>(
    client: ChatAuthenticatedSocket,
    action: (userId: string) => Promise<ChatSocketAck<T>>,
  ): Promise<ChatSocketAck<T>> {
    const userId = client.data.chatUser?.userId;
    if (!userId) {
      const authError = new DomainException(ErrorCode.UNAUTHORIZED, CHAT_ERROR_MESSAGES.SOCKET_AUTH_REQUIRED);
      this._emitClientError(client, authError);
      return { ok: false, error: authError.message };
    }

    try {
      await this._presenceService.refreshPresence(userId);
      return await action(userId);
    } catch (error: unknown) {
      const formatted = this._emitClientError(client, error);
      return { ok: false, error: formatted };
    }
  }

  private _emitToUser(userId: string, event: string, payload: unknown): void {
    if (!this.server) {
      this._logger.warn(`Cannot emit ${event}: WebSocket server is not initialized.`);
      return;
    }
    this.server.to(this._userRoom(userId)).emit(event, payload);
  }

  private _emitClientError(client: ChatAuthenticatedSocket, error: unknown): string {
    const code = error instanceof DomainException ? error.code : ErrorCode.INTERNAL_SERVER_ERROR;
    const { message } = normalizeError(error);
    client.emit(CHAT_SOCKET_EVENTS.ERROR, { code, message });
    return message;
  }

  private _userRoom(userId: string): string {
    return `${CHAT_TRANSPORT.USER_ROOM_PREFIX}${userId}`;
  }
}
