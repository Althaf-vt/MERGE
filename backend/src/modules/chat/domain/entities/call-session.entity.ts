import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../constants/chat-error-messages.constant';
import { CALL_POLICY } from '../constants/chat.constants';
import { CallEndReason, CallStatus, CallType } from '../enums/chat.enums';
import { CallSessionProps, CallSessionSnapshot, CreateCallSessionParams } from '../interfaces/call-session.types';

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function cloneOptionalDate(value: Date | null): Date | null {
  return value ? cloneDate(value) : null;
}

export class CallSession extends AggregateRoot {
  private _props: CallSessionSnapshot;

  private constructor(props: CallSessionProps) {
    super();
    const callId = props.callId.trim();
    const conversationId = props.conversationId.trim();
    const callerId = props.callerId.trim();
    const calleeId = props.calleeId.trim();

    CallSession.assertInvariants(callId, conversationId, callerId, calleeId, props.durationSeconds);

    this._props = {
      id: props.id,
      callId,
      conversationId,
      callerId,
      calleeId,
      callType: props.callType,
      status: props.status,
      startedAt: cloneOptionalDate(props.startedAt),
      endedAt: cloneOptionalDate(props.endedAt),
      durationSeconds: Math.floor(props.durationSeconds),
      endReason: props.endReason,
      createdAt: cloneDate(props.createdAt),
      updatedAt: cloneDate(props.updatedAt),
    };
  }

  private static assertInvariants(
    callId: string,
    conversationId: string,
    callerId: string,
    calleeId: string,
    durationSeconds: number,
  ): void {
    if (!callId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CALL_ID_REQUIRED);
    }
    if (!conversationId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CONVERSATION_ID_REQUIRED);
    }
    if (!callerId || !calleeId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CALL_PARTICIPANTS_REQUIRED);
    }
    if (callerId === calleeId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CANNOT_CALL_SELF);
    }
    if (!Number.isFinite(durationSeconds) || durationSeconds < 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CALL_DURATION_INVALID);
    }
  }

  public static create(params: CreateCallSessionParams): CallSession {
    const now = cloneDate(params.now ?? new Date());
    return new CallSession({
      callId: params.callId,
      conversationId: params.conversationId,
      callerId: params.callerId,
      calleeId: params.calleeId,
      callType: params.callType,
      status: CallStatus.RINGING,
      startedAt: null,
      endedAt: null,
      durationSeconds: 0,
      endReason: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static reconstitute(props: CallSessionProps): CallSession {
    return new CallSession(props);
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get callId(): string {
    return this._props.callId;
  }

  get conversationId(): string {
    return this._props.conversationId;
  }

  get callerId(): string {
    return this._props.callerId;
  }

  get calleeId(): string {
    return this._props.calleeId;
  }

  get callType(): CallType {
    return this._props.callType;
  }

  get status(): CallStatus {
    return this._props.status;
  }

  get startedAt(): Date | null {
    return cloneOptionalDate(this._props.startedAt);
  }

  get endedAt(): Date | null {
    return cloneOptionalDate(this._props.endedAt);
  }

  get durationSeconds(): number {
    return this._props.durationSeconds;
  }

  get endReason(): CallEndReason | null {
    return this._props.endReason;
  }

  get createdAt(): Date {
    return cloneDate(this._props.createdAt);
  }

  get updatedAt(): Date {
    return cloneDate(this._props.updatedAt);
  }

  public isParticipant(userId: string): boolean {
    return this._props.callerId === userId || this._props.calleeId === userId;
  }

  public isRinging(): boolean {
    return this._props.status === CallStatus.RINGING;
  }

  public assertParticipant(userId: string): void {
    if (!this.isParticipant(userId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.CALL_NOT_PARTICIPANT);
    }
  }

  public getPeerId(userId: string): string {
    this.assertParticipant(userId);
    return this._props.callerId === userId ? this._props.calleeId : this._props.callerId;
  }

  public assertSignalable(): void {
    if (this._props.status !== CallStatus.RINGING && this._props.status !== CallStatus.ACTIVE) {
      throw new DomainException(ErrorCode.CONFLICT, CHAT_ERROR_MESSAGES.CALL_NOT_SIGNALABLE);
    }
  }

  public resolveSignalablePeer(senderId: string): string {
    this.assertSignalable();
    return this.getPeerId(senderId);
  }

  public accept(actorUserId: string, now: Date = new Date()): void {
    this.assertCallee(actorUserId);
    if (this._props.status !== CallStatus.RINGING) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.ACTIVE),
      );
    }

    const timestamp = cloneDate(now);
    this._props = {
      ...this._props,
      status: CallStatus.ACTIVE,
      startedAt: timestamp,
      updatedAt: timestamp,
    };
  }

  public decline(actorUserId: string, now: Date = new Date()): void {
    this.assertCallee(actorUserId);
    if (this._props.status !== CallStatus.RINGING) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.DECLINED),
      );
    }

    const timestamp = cloneDate(now);
    this._props = {
      ...this._props,
      status: CallStatus.DECLINED,
      endedAt: timestamp,
      durationSeconds: 0,
      endReason: CallEndReason.DECLINED,
      updatedAt: timestamp,
    };
  }

  public cancel(actorUserId: string, now: Date = new Date()): void {
    this.assertCaller(actorUserId);
    if (this._props.status !== CallStatus.RINGING) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.MISSED),
      );
    }

    const timestamp = cloneDate(now);
    this._props = {
      ...this._props,
      status: CallStatus.MISSED,
      endedAt: timestamp,
      durationSeconds: 0,
      endReason: CallEndReason.CANCELLED,
      updatedAt: timestamp,
    };
  }

  public markMissed(now: Date = new Date()): void {
    if (this._props.status !== CallStatus.RINGING) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.MISSED),
      );
    }

    const timestamp = cloneDate(now);
    this._props = {
      ...this._props,
      status: CallStatus.MISSED,
      endedAt: timestamp,
      durationSeconds: 0,
      endReason: CallEndReason.MISSED,
      updatedAt: timestamp,
    };
  }

  public terminate(actorUserId: string, now: Date = new Date()): void {
    if (this.isRinging()) {
      this.cancel(actorUserId, now);
      return;
    }

    this.end(actorUserId, now);
  }

  public end(actorUserId: string, now: Date = new Date()): void {
    this.assertParticipant(actorUserId);
    if (this._props.status !== CallStatus.ACTIVE) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.ENDED),
      );
    }

    const timestamp = cloneDate(now);
    this._props = {
      ...this._props,
      status: CallStatus.ENDED,
      endedAt: timestamp,
      durationSeconds: this.calculateDurationSeconds(timestamp),
      endReason: CallEndReason.COMPLETED,
      updatedAt: timestamp,
    };
  }

  public fail(now: Date = new Date()): void {
    if (this._props.status !== CallStatus.RINGING && this._props.status !== CallStatus.ACTIVE) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.FAILED),
      );
    }

    const timestamp = cloneDate(now);
    const durationSeconds = this._props.status === CallStatus.ACTIVE ? this.calculateDurationSeconds(timestamp) : 0;

    this._props = {
      ...this._props,
      status: CallStatus.FAILED,
      endedAt: timestamp,
      durationSeconds,
      endReason: CallEndReason.FAILED,
      updatedAt: timestamp,
    };
  }

  public toJSON(): CallSessionSnapshot {
    return {
      ...this._props,
      startedAt: cloneOptionalDate(this._props.startedAt),
      endedAt: cloneOptionalDate(this._props.endedAt),
      createdAt: cloneDate(this._props.createdAt),
      updatedAt: cloneDate(this._props.updatedAt),
    };
  }

  private assertCallee(actorUserId: string): void {
    this.assertParticipant(actorUserId);
    if (actorUserId !== this._props.calleeId) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.CALL_ONLY_CALLEE_CAN_RESPOND);
    }
  }

  private assertCaller(actorUserId: string): void {
    this.assertParticipant(actorUserId);
    if (actorUserId !== this._props.callerId) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.CALL_ONLY_CALLER_CAN_CANCEL);
    }
  }

  private calculateDurationSeconds(now: Date): number {
    const startedMs = this._props.startedAt ? this._props.startedAt.getTime() : now.getTime();
    return Math.max(0, Math.floor((now.getTime() - startedMs) / CALL_POLICY.MS_PER_SECOND));
  }
}
