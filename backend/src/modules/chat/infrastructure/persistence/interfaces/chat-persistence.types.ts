import { CallEndReason, CallStatus, CallType } from '../../../domain/enums/chat.enums';

export interface UnreadSumAggregationRow {
  total: number;
}

export interface CallSessionPersistenceData {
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
}
