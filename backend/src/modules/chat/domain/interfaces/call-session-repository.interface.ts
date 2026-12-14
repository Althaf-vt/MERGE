import { CallSession } from '../entities/call-session.entity';
import { CallSessionStatusTransition } from '../interfaces/call-session.types';

export const CALL_SESSION_REPOSITORY = 'CALL_SESSION_REPOSITORY';

export interface ICallSessionRepository {
  create(session: CallSession): Promise<CallSession>;
  findByCallId(callId: string): Promise<CallSession | null>;
  findActiveByConversationOrUsers(
    conversationId: string,
    callerId: string,
    calleeId: string,
  ): Promise<CallSession | null>;
  transitionStatusAtomically(callId: string, transition: CallSessionStatusTransition): Promise<CallSession | null>;
  hasInteractionBetweenUsers(userAId: string, userBId: string, callId: string): Promise<boolean>;
}
