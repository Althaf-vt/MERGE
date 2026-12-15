import { CallSession } from '../entities/call-session.entity';
import { CallStatus } from '../enums/chat.enums';

export const CALL_SESSION_REPOSITORY = 'CALL_SESSION_REPOSITORY';
export const CALL_INTERACTION_QUERY_REPOSITORY = 'CALL_INTERACTION_QUERY_REPOSITORY';

export interface CallSessionDashboardSnapshot {
  readonly totalCallSessions: number;
  readonly callsInRange: number;
}

export interface ICallSessionRepository {
  create(session: CallSession): Promise<CallSession>;
  findByCallId(callId: string): Promise<CallSession | null>;
  findActiveByConversationOrUsers(
    conversationId: string,
    callerId: string,
    calleeId: string,
  ): Promise<CallSession | null>;
  saveWithExpectedStatus(session: CallSession, expectedStatuses: readonly CallStatus[]): Promise<CallSession | null>;
  getDashboardCounts(startDate: Date, endDate: Date): Promise<CallSessionDashboardSnapshot>;
}

export interface ICallInteractionQueryRepository {
  hasInteractionBetweenUsers(userAId: string, userBId: string, callId: string): Promise<boolean>;
}
