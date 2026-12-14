import { Injectable, Logger } from '@nestjs/common';
import {
  CallAcceptedPayload,
  CallEndedPayload,
  CallIceCandidatePayload,
  CallIncomingPayload,
  CallRingingPayload,
  CallSdpPayload,
  ICallLifecycleNotifier,
  ICallSignalingNotifier,
} from '../../application/interfaces/call-realtime-notifier.interface';
import {
  ChatConversationUpdatedPayload,
  ChatReceiptUpdatePayload,
  ChatUnreadUpdatePayload,
  ChatViewOnceConsumedPayload,
  IChatRealtimeNotifier,
} from '../../application/interfaces/chat-realtime-notifier.interface';
import { ChatMessageResponseDto } from '../../application/dtos/chat-message.dto';
import { CHAT_SOCKET_EVENTS, CHAT_TRANSPORT } from '../../presentation/constants/chat-transport.constant';
import { ChatServerToClientEvents, ChatSocketServer } from '../../presentation/interfaces/chat-gateway.types';

@Injectable()
export class ChatRealtimeNotifierService
  implements IChatRealtimeNotifier, ICallLifecycleNotifier, ICallSignalingNotifier
{
  private readonly _logger = new Logger(ChatRealtimeNotifierService.name);
  private _server: ChatSocketServer | null = null;

  setServer(server: ChatSocketServer): void {
    this._server = server;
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

  notifyCallRinging(callerId: string, payload: CallRingingPayload): void {
    this._emitToUser(callerId, CHAT_SOCKET_EVENTS.CALL_RINGING, payload);
  }

  notifyCallIncoming(calleeId: string, payload: CallIncomingPayload): void {
    this._emitToUser(calleeId, CHAT_SOCKET_EVENTS.CALL_INCOMING, payload);
  }

  notifyCallAccepted(callerId: string, payload: CallAcceptedPayload): void {
    this._emitToUser(callerId, CHAT_SOCKET_EVENTS.CALL_ACCEPTED, payload);
  }

  notifyCallOffer(peerId: string, payload: CallSdpPayload): void {
    this._emitToUser(peerId, CHAT_SOCKET_EVENTS.CALL_OFFER, payload);
  }

  notifyCallAnswer(peerId: string, payload: CallSdpPayload): void {
    this._emitToUser(peerId, CHAT_SOCKET_EVENTS.CALL_ANSWER, payload);
  }

  notifyCallIceCandidate(peerId: string, payload: CallIceCandidatePayload): void {
    this._emitToUser(peerId, CHAT_SOCKET_EVENTS.CALL_ICE_CANDIDATE, payload);
  }

  notifyCallEnded(userId: string, payload: CallEndedPayload): void {
    this._emitToUser(userId, CHAT_SOCKET_EVENTS.CALL_ENDED, payload);
  }

  private _emitToUser<E extends keyof ChatServerToClientEvents>(
    userId: string,
    event: E,
    ...args: Parameters<ChatServerToClientEvents[E]>
  ): void {
    if (!this._server) {
      this._logger.warn(`Cannot emit ${String(event)}: WebSocket server is not initialized.`);
      return;
    }
    this._server.to(`${CHAT_TRANSPORT.USER_ROOM_PREFIX}${userId}`).emit(event, ...args);
  }
}
