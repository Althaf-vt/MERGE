import { CallEndReason, CallStatus, CallType } from '../enums/chat.enums';

export interface CallSessionProps {
  readonly id?: string;
  readonly callId: string;
  readonly conversationId: string;
  readonly callerId: string;
  readonly calleeId: string;
  readonly callType: CallType;
  readonly status: CallStatus;
  readonly startedAt: Date | null;
  readonly endedAt: Date | null;
  readonly durationSeconds: number;
  readonly endReason: CallEndReason | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CallSessionSnapshot {
  readonly id: string | undefined;
  readonly callId: string;
  readonly conversationId: string;
  readonly callerId: string;
  readonly calleeId: string;
  readonly callType: CallType;
  readonly status: CallStatus;
  readonly startedAt: Date | null;
  readonly endedAt: Date | null;
  readonly durationSeconds: number;
  readonly endReason: CallEndReason | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CreateCallSessionParams {
  readonly callId: string;
  readonly conversationId: string;
  readonly callerId: string;
  readonly calleeId: string;
  readonly callType: CallType;
  readonly now?: Date;
}
