import { CallEndReason, CallType } from '../../domain/enums/chat.enums';
import { CallCallerSummaryDto, IceServerDto } from '../dtos/chat-call.dto';

export const CALL_LIFECYCLE_NOTIFIER = 'CALL_LIFECYCLE_NOTIFIER';
export const CALL_SIGNALING_NOTIFIER = 'CALL_SIGNALING_NOTIFIER';

export interface CallRingingPayload {
  readonly callId: string;
  readonly conversationId: string;
  readonly calleeId: string;
  readonly callType: CallType;
  readonly iceServers: IceServerDto[];
}

export interface CallIncomingPayload {
  readonly callId: string;
  readonly conversationId: string;
  readonly callType: CallType;
  readonly callerSummary: CallCallerSummaryDto;
}

export interface CallAcceptedPayload {
  readonly callId: string;
  readonly conversationId: string;
  readonly iceServers: IceServerDto[];
  readonly startedAt: Date;
}

export interface CallSdpPayload {
  readonly callId: string;
  readonly fromUserId: string;
  readonly sdp: string;
}

export interface CallIceCandidatePayload {
  readonly callId: string;
  readonly fromUserId: string;
  readonly candidate: string;
  readonly sdpMid?: string | null;
  readonly sdpMLineIndex?: number | null;
}

export interface CallEndedPayload {
  readonly callId: string;
  readonly conversationId: string;
  readonly reason: CallEndReason;
  readonly durationSeconds: number;
  readonly endedAt: Date;
}

export interface ICallLifecycleNotifier {
  notifyCallRinging(callerId: string, payload: CallRingingPayload): void;
  notifyCallIncoming(calleeId: string, payload: CallIncomingPayload): void;
  notifyCallAccepted(callerId: string, payload: CallAcceptedPayload): void;
  notifyCallEnded(userId: string, payload: CallEndedPayload): void;
}

export interface ICallSignalingNotifier {
  notifyCallOffer(peerId: string, payload: CallSdpPayload): void;
  notifyCallAnswer(peerId: string, payload: CallSdpPayload): void;
  notifyCallIceCandidate(peerId: string, payload: CallIceCandidatePayload): void;
}
