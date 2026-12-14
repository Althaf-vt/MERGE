import { Server, Socket } from 'socket.io';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { ChatMessageResponseDto } from '../../application/dtos/chat-message.dto';
import {
  CallAcceptedPayload,
  CallEndedPayload,
  CallIceCandidatePayload,
  CallIncomingPayload,
  CallRingingPayload,
  CallSdpPayload,
} from '../../application/interfaces/call-realtime-notifier.interface';
import {
  ChatConversationUpdatedPayload,
  ChatPresenceUpdatePayload,
  ChatReceiptUpdatePayload,
  ChatUnreadUpdatePayload,
  ChatViewOnceConsumedPayload,
} from '../../application/interfaces/chat-realtime-notifier.interface';
import { AuthenticatedChatUser } from '../../application/interfaces/chat-socket-auth.interface';
import { CHAT_SOCKET_EVENTS } from '../constants/chat-transport.constant';

export interface ChatSocketData {
  chatUser?: AuthenticatedChatUser;
}

export interface ChatSocketErrorPayload {
  readonly code: ErrorCode;
  readonly message: string;
}

export interface ChatServerToClientEvents {
  [CHAT_SOCKET_EVENTS.NEW_MESSAGE]: (payload: ChatMessageResponseDto) => void;
  [CHAT_SOCKET_EVENTS.RECEIPT_UPDATE]: (payload: ChatReceiptUpdatePayload) => void;
  [CHAT_SOCKET_EVENTS.UNREAD_UPDATE]: (payload: ChatUnreadUpdatePayload) => void;
  [CHAT_SOCKET_EVENTS.CONVERSATION_UPDATED]: (payload: ChatConversationUpdatedPayload) => void;
  [CHAT_SOCKET_EVENTS.VIEW_ONCE_CONSUMED]: (payload: ChatViewOnceConsumedPayload) => void;
  [CHAT_SOCKET_EVENTS.PRESENCE_UPDATE]: (payload: ChatPresenceUpdatePayload) => void;
  [CHAT_SOCKET_EVENTS.CALL_RINGING]: (payload: CallRingingPayload) => void;
  [CHAT_SOCKET_EVENTS.CALL_INCOMING]: (payload: CallIncomingPayload) => void;
  [CHAT_SOCKET_EVENTS.CALL_ACCEPTED]: (payload: CallAcceptedPayload) => void;
  [CHAT_SOCKET_EVENTS.CALL_OFFER]: (payload: CallSdpPayload) => void;
  [CHAT_SOCKET_EVENTS.CALL_ANSWER]: (payload: CallSdpPayload) => void;
  [CHAT_SOCKET_EVENTS.CALL_ICE_CANDIDATE]: (payload: CallIceCandidatePayload) => void;
  [CHAT_SOCKET_EVENTS.CALL_ENDED]: (payload: CallEndedPayload) => void;
  [CHAT_SOCKET_EVENTS.ERROR]: (payload: ChatSocketErrorPayload) => void;
}

export type ChatSocketServer = Server<
  Record<string, never>,
  ChatServerToClientEvents,
  Record<string, never>,
  ChatSocketData
>;

export type ChatAuthenticatedSocket = Socket<
  Record<string, never>,
  ChatServerToClientEvents,
  Record<string, never>,
  ChatSocketData
>;

export interface ChatSocketAck<T = undefined> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: string;
}
