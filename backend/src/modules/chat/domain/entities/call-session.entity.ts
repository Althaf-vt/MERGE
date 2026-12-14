import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../constants/chat-error-messages.constant';
import { CallEndReason, CallStatus, CallType } from '../enums/chat.enums';
import { CallSessionProps, CallSessionSnapshot, CreateCallSessionParams } from '../interfaces/call-session.types';

export class CallSession extends AggregateRoot {
  private _props: CallSessionSnapshot;

  private constructor(props: CallSessionProps) {
    super();
    this._props = {
      id: props.id,
      callId: props.callId.trim(),
      conversationId: props.conversationId.trim(),
      callerId: props.callerId.trim(),
      calleeId: props.calleeId.trim(),
      callType: props.callType,
      status: props.status,
      startedAt: props.startedAt,
      endedAt: props.endedAt,
      durationSeconds: Math.max(0, Math.floor(props.durationSeconds)),
      endReason: props.endReason,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    };
  }

  public static create(params: CreateCallSessionParams): CallSession {
    const callId = params.callId.trim();
    const conversationId = params.conversationId.trim();
    const callerId = params.callerId.trim();
    const calleeId = params.calleeId.trim();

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

    const now = params.now ?? new Date();
    return new CallSession({
      callId,
      conversationId,
      callerId,
      calleeId,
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
    return this._props.startedAt;
  }

  get endedAt(): Date | null {
    return this._props.endedAt;
  }

  get durationSeconds(): number {
    return this._props.durationSeconds;
  }

  get endReason(): CallEndReason | null {
    return this._props.endReason;
  }

  get createdAt(): Date {
    return this._props.createdAt;
  }

  get updatedAt(): Date {
    return this._props.updatedAt;
  }

  public isParticipant(userId: string): boolean {
    return this._props.callerId === userId || this._props.calleeId === userId;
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

  public accept(actorUserId: string, now: Date = new Date()): void {
    this.assertParticipant(actorUserId);
    if (actorUserId !== this._props.calleeId) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.CALL_ONLY_CALLEE_CAN_RESPOND);
    }
    if (this._props.status !== CallStatus.RINGING) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.ACTIVE),
      );
    }

    this._props = {
      ...this._props,
      status: CallStatus.ACTIVE,
      startedAt: now,
      updatedAt: now,
    };
  }

  public decline(actorUserId: string, now: Date = new Date()): void {
    this.assertParticipant(actorUserId);
    if (actorUserId !== this._props.calleeId) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.CALL_ONLY_CALLEE_CAN_RESPOND);
    }
    if (this._props.status !== CallStatus.RINGING) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.DECLINED),
      );
    }

    this._props = {
      ...this._props,
      status: CallStatus.DECLINED,
      endedAt: now,
      durationSeconds: 0,
      endReason: CallEndReason.DECLINED,
      updatedAt: now,
    };
  }

  public markMissed(now: Date = new Date()): void {
    if (this._props.status !== CallStatus.RINGING) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.MISSED),
      );
    }

    this._props = {
      ...this._props,
      status: CallStatus.MISSED,
      endedAt: now,
      durationSeconds: 0,
      endReason: CallEndReason.MISSED,
      updatedAt: now,
    };
  }

  public end(actorUserId: string, now: Date = new Date()): void {
    this.assertParticipant(actorUserId);

    if (this._props.status === CallStatus.RINGING) {
      this._props = {
        ...this._props,
        status: CallStatus.MISSED,
        endedAt: now,
        durationSeconds: 0,
        endReason: CallEndReason.CANCELLED,
        updatedAt: now,
      };
      return;
    }

    if (this._props.status !== CallStatus.ACTIVE) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.ENDED),
      );
    }

    const startedMs = this._props.startedAt ? this._props.startedAt.getTime() : now.getTime();
    const durationSeconds = Math.max(0, Math.floor((now.getTime() - startedMs) / 1000));

    this._props = {
      ...this._props,
      status: CallStatus.ENDED,
      endedAt: now,
      durationSeconds,
      endReason: CallEndReason.COMPLETED,
      updatedAt: now,
    };
  }

  public fail(now: Date = new Date()): void {
    if (this._props.status !== CallStatus.RINGING && this._props.status !== CallStatus.ACTIVE) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(this._props.status, CallStatus.FAILED),
      );
    }

    const startedMs = this._props.startedAt ? this._props.startedAt.getTime() : now.getTime();
    const durationSeconds =
      this._props.status === CallStatus.ACTIVE ? Math.max(0, Math.floor((now.getTime() - startedMs) / 1000)) : 0;

    this._props = {
      ...this._props,
      status: CallStatus.FAILED,
      endedAt: now,
      durationSeconds,
      endReason: CallEndReason.FAILED,
      updatedAt: now,
    };
  }

  public toJSON(): CallSessionSnapshot {
    return { ...this._props };
  }
}
