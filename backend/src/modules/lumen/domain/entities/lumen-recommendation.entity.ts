import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { LUMEN_ERROR_MESSAGES } from '../constants/lumen-error-messages.constant';
import { LUMEN_POLICY } from '../constants/lumen.constants';
import { LumenRecommendationStatus } from '../enums/lumen.enums';
import {
  ApproveLumenRecommendationInput,
  LumenRecommendationProps,
  LumenRecommendationSnapshot,
} from '../interfaces/lumen-recommendation.types';

function cloneDate(value: Date): Date {
  return new Date(value.getTime());
}

function cloneOptionalDate(value: Date | null): Date | null {
  return value ? cloneDate(value) : null;
}

function assertValidDate(value: Date): Date {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.INVALID_DATE);
  }
  return cloneDate(value);
}

export class LumenRecommendation extends AggregateRoot {
  private readonly _props: LumenRecommendationProps;

  constructor(props: LumenRecommendationProps) {
    super();
    this.validateProps(props);
    this._props = {
      ...props,
      userId: props.userId.trim(),
      candidateId: props.candidateId.trim(),
      recommendationCode: props.recommendationCode.trim(),
      assessment: props.assessment.trim(),
      compatibilityHighlights: [...props.compatibilityHighlights],
      selectionReasons: [...props.selectionReasons],
      alignmentAreas: [...props.alignmentAreas],
      actedAt: cloneOptionalDate(props.actedAt),
      expiresAt: cloneDate(props.expiresAt),
      createdAt: props.createdAt ? cloneDate(props.createdAt) : undefined,
      updatedAt: props.updatedAt ? cloneDate(props.updatedAt) : undefined,
    };
  }

  private validateProps(props: LumenRecommendationProps): void {
    const userId = props.userId?.trim();
    const candidateId = props.candidateId?.trim();

    if (!userId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.USER_ID_REQUIRED);
    }
    if (!candidateId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.CANDIDATE_ID_REQUIRED);
    }
    if (userId === candidateId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.SELF_RECOMMENDATION_FORBIDDEN);
    }
    if (!props.recommendationCode?.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.RECOMMENDATION_CODE_REQUIRED);
    }
    if (
      !Number.isFinite(props.matchScore) ||
      props.matchScore < LUMEN_POLICY.MIN_MATCH_SCORE ||
      props.matchScore > LUMEN_POLICY.MAX_MATCH_SCORE
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.INVALID_MATCH_SCORE);
    }
    if (!props.assessment?.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.ASSESSMENT_REQUIRED);
    }
    if (props.compatibilityHighlights.length > LUMEN_POLICY.MAX_HIGHLIGHTS) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.TOO_MANY_COMPATIBILITY_HIGHLIGHTS);
    }
    if (!(props.expiresAt instanceof Date) || Number.isNaN(props.expiresAt.getTime())) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.EXPIRES_AT_REQUIRED);
    }
    if (
      !Number.isInteger(props.scheduledUtcHour) ||
      props.scheduledUtcHour < LUMEN_POLICY.UTC_HOUR_MIN ||
      props.scheduledUtcHour > LUMEN_POLICY.UTC_HOUR_MAX
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.INVALID_SCHEDULED_UTC_HOUR);
    }
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get recommendationCode(): string {
    return this._props.recommendationCode;
  }

  get userId(): string {
    return this._props.userId;
  }

  get candidateId(): string {
    return this._props.candidateId;
  }

  get matchScore(): number {
    return this._props.matchScore;
  }

  get assessment(): string {
    return this._props.assessment;
  }

  get compatibilityHighlights(): string[] {
    return [...this._props.compatibilityHighlights];
  }

  get selectionReasons(): string[] {
    return [...this._props.selectionReasons];
  }

  get alignmentAreas(): string[] {
    return [...this._props.alignmentAreas];
  }

  get initialDraftMessage(): string | null {
    return this._props.initialDraftMessage;
  }

  get aiFallbackUsed(): boolean {
    return this._props.aiFallbackUsed;
  }

  get modelUsed(): string {
    return this._props.modelUsed;
  }

  get status(): LumenRecommendationStatus {
    return this._props.status;
  }

  get finalSentMessage(): string | null {
    return this._props.finalSentMessage;
  }

  get draftEdited(): boolean {
    return this._props.draftEdited;
  }

  get resultingConnectionId(): string | null {
    return this._props.resultingConnectionId;
  }

  get isInstantMatch(): boolean {
    return this._props.isInstantMatch;
  }

  get actedAt(): Date | null {
    return cloneOptionalDate(this._props.actedAt);
  }

  get expiresAt(): Date {
    return cloneDate(this._props.expiresAt);
  }

  get scheduledForLocalDate(): string {
    return this._props.scheduledForLocalDate;
  }

  get scheduledUtcHour(): number {
    return this._props.scheduledUtcHour;
  }

  get createdAt(): Date | undefined {
    return this._props.createdAt ? cloneDate(this._props.createdAt) : undefined;
  }

  get updatedAt(): Date | undefined {
    return this._props.updatedAt ? cloneDate(this._props.updatedAt) : undefined;
  }

  isExpiredAt(now: Date = new Date()): boolean {
    const validNow = assertValidDate(now);
    return this._props.expiresAt.getTime() <= validNow.getTime();
  }

  ensurePendingAndNotExpired(now: Date = new Date()): void {
    const validNow = assertValidDate(now);
    if (this._props.status !== LumenRecommendationStatus.PENDING) {
      throw new DomainException(
        ErrorCode.LUMEN_INVALID_STATE_TRANSITION,
        LUMEN_ERROR_MESSAGES.RECOMMENDATION_NOT_PENDING,
      );
    }
    if (this.isExpiredAt(validNow)) {
      throw new DomainException(ErrorCode.LUMEN_RECOMMENDATION_EXPIRED, LUMEN_ERROR_MESSAGES.RECOMMENDATION_EXPIRED);
    }
  }

  approveAndSend(input: ApproveLumenRecommendationInput): void {
    const actedAt = assertValidDate(input.actedAt ?? new Date());
    this.ensurePendingAndNotExpired(actedAt);

    this._props.status = LumenRecommendationStatus.APPROVED_AND_SENT;
    this._props.finalSentMessage = input.finalSentMessage;
    this._props.draftEdited = (input.finalSentMessage ?? '') !== (this._props.initialDraftMessage ?? '');
    this._props.resultingConnectionId = input.resultingConnectionId;
    this._props.isInstantMatch = input.isInstantMatch;
    this._props.actedAt = actedAt;
  }

  discard(actedAt: Date = new Date()): void {
    const validActedAt = assertValidDate(actedAt);
    this.ensurePendingAndNotExpired(validActedAt);

    this._props.status = LumenRecommendationStatus.DISCARDED;
    this._props.actedAt = validActedAt;
  }

  markExpired(now: Date = new Date()): void {
    const validNow = assertValidDate(now);
    if (this._props.status !== LumenRecommendationStatus.PENDING) {
      throw new DomainException(
        ErrorCode.LUMEN_INVALID_STATE_TRANSITION,
        LUMEN_ERROR_MESSAGES.RECOMMENDATION_NOT_PENDING,
      );
    }

    this._props.status = LumenRecommendationStatus.EXPIRED;
    this._props.actedAt = validNow;
  }

  toJSON(): LumenRecommendationSnapshot {
    return {
      id: this._props.id,
      recommendationCode: this._props.recommendationCode,
      userId: this._props.userId,
      candidateId: this._props.candidateId,
      matchScore: this._props.matchScore,
      assessment: this._props.assessment,
      compatibilityHighlights: [...this._props.compatibilityHighlights],
      selectionReasons: [...this._props.selectionReasons],
      alignmentAreas: [...this._props.alignmentAreas],
      initialDraftMessage: this._props.initialDraftMessage,
      aiFallbackUsed: this._props.aiFallbackUsed,
      modelUsed: this._props.modelUsed,
      status: this._props.status,
      finalSentMessage: this._props.finalSentMessage,
      draftEdited: this._props.draftEdited,
      resultingConnectionId: this._props.resultingConnectionId,
      isInstantMatch: this._props.isInstantMatch,
      actedAt: cloneOptionalDate(this._props.actedAt),
      expiresAt: cloneDate(this._props.expiresAt),
      scheduledForLocalDate: this._props.scheduledForLocalDate,
      scheduledUtcHour: this._props.scheduledUtcHour,
      createdAt: this._props.createdAt ? cloneDate(this._props.createdAt) : undefined,
      updatedAt: this._props.updatedAt ? cloneDate(this._props.updatedAt) : undefined,
    };
  }
}
