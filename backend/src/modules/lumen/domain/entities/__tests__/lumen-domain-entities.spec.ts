import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { LumenActivityEventType, LumenRecommendationStatus } from '../../enums/lumen.enums';
import { LumenRecommendationProps } from '../../interfaces/lumen-recommendation.types';
import { LumenActivityLog } from '../lumen-activity-log.entity';
import { LumenRecommendation } from '../lumen-recommendation.entity';

function buildValidProps(overrides: Partial<LumenRecommendationProps> = {}): LumenRecommendationProps {
  return {
    id: 'rec-1',
    recommendationCode: 'MRG-LMN-20261215-0001',
    userId: 'user-a',
    candidateId: 'user-b',
    matchScore: 88,
    assessment: 'Strong shared values around family and communication.',
    compatibilityHighlights: ['Shared relationship goals', 'Same city'],
    selectionReasons: ['High personality alignment'],
    alignmentAreas: ['Communication', 'Lifestyle'],
    initialDraftMessage: 'Hi! Loved your thoughts on weekend hikes.',
    aiFallbackUsed: false,
    modelUsed: 'gemini-2.5-flash',
    status: LumenRecommendationStatus.PENDING,
    finalSentMessage: null,
    draftEdited: false,
    resultingConnectionId: null,
    isInstantMatch: false,
    actedAt: null,
    expiresAt: new Date('2026-12-17T12:00:00.000Z'),
    scheduledForLocalDate: '2026-12-15',
    scheduledUtcHour: 10,
    ...overrides,
  };
}

function captureDomainErrorCode(action: () => void): ErrorCode | undefined {
  try {
    action();
    return undefined;
  } catch (error: unknown) {
    expect(error).toBeInstanceOf(DomainException);
    return (error as DomainException).code;
  }
}

describe('LumenRecommendation & LumenActivityLog', () => {
  it('forbids self-recommendation, invalid match scores, out-of-range UTC hour, and excessive highlights', () => {
    expect(() => new LumenRecommendation(buildValidProps({ candidateId: 'user-a' }))).toThrow(DomainException);
    expect(() => new LumenRecommendation(buildValidProps({ matchScore: 101 }))).toThrow(DomainException);
    expect(() => new LumenRecommendation(buildValidProps({ matchScore: -1 }))).toThrow(DomainException);
    expect(() => new LumenRecommendation(buildValidProps({ scheduledUtcHour: 24 }))).toThrow(DomainException);
    expect(() => new LumenRecommendation(buildValidProps({ scheduledUtcHour: -1 }))).toThrow(DomainException);
    expect(
      () => new LumenRecommendation(buildValidProps({ compatibilityHighlights: ['1', '2', '3', '4', '5'] })),
    ).toThrow(DomainException);
  });

  it('clones Date instances so external mutations cannot corrupt entity invariants', () => {
    const inputExpiry = new Date('2026-12-17T12:00:00.000Z');
    const rec = new LumenRecommendation(buildValidProps({ expiresAt: inputExpiry }));

    inputExpiry.setUTCFullYear(2099);
    rec.expiresAt.setUTCFullYear(2099);
    rec.toJSON().expiresAt.setUTCFullYear(2099);

    expect(rec.expiresAt.getUTCFullYear()).toBe(2026);
  });

  it('transitions PENDING -> APPROVED_AND_SENT and tracks draftEdited', () => {
    const rec = new LumenRecommendation(buildValidProps());
    const actedAt = new Date('2026-12-15T14:00:00.000Z');

    rec.approveAndSend({
      finalSentMessage: 'Edited opening message!',
      resultingConnectionId: 'conn-1',
      isInstantMatch: true,
      actedAt,
    });

    expect(rec.status).toBe(LumenRecommendationStatus.APPROVED_AND_SENT);
    expect(rec.draftEdited).toBe(true);
    expect(rec.isInstantMatch).toBe(true);
    expect(rec.resultingConnectionId).toBe('conn-1');
    expect(rec.actedAt).toEqual(actedAt);
  });

  it('rejects approval or discard after expiration, invalid actedAt, or non-pending state', () => {
    const expiredRec = new LumenRecommendation(buildValidProps());
    const afterExpiry = new Date('2026-12-18T00:00:00.000Z');

    expect(captureDomainErrorCode(() => expiredRec.discard(afterExpiry))).toBe(ErrorCode.LUMEN_RECOMMENDATION_EXPIRED);
    expect(captureDomainErrorCode(() => expiredRec.discard(new Date('invalid')))).toBe(ErrorCode.VALIDATION_FAILED);

    const pendingRec = new LumenRecommendation(buildValidProps());
    pendingRec.markExpired(afterExpiry);
    expect(pendingRec.status).toBe(LumenRecommendationStatus.EXPIRED);
    expect(captureDomainErrorCode(() => pendingRec.discard())).toBe(ErrorCode.LUMEN_INVALID_STATE_TRANSITION);
  });

  it('creates immutable LumenActivityLog snapshots and validates required fields', () => {
    expect(
      () =>
        new LumenActivityLog({
          userId: '   ',
          candidateId: null,
          eventType: LumenActivityEventType.GENERATED,
          metadata: {},
        }),
    ).toThrow(DomainException);

    const createdAt = new Date('2026-12-15T12:00:00.000Z');
    const log = new LumenActivityLog({
      id: 'log-1',
      userId: 'user-a',
      candidateId: '   ',
      eventType: LumenActivityEventType.GENERATED,
      metadata: { matchScore: 88, aiFallbackUsed: false },
      createdAt,
    });

    createdAt.setUTCFullYear(2099);
    const snapshot = log.toJSON();
    expect(snapshot.candidateId).toBeNull();
    expect(snapshot.eventType).toBe(LumenActivityEventType.GENERATED);
    expect(snapshot.metadata).toEqual({ matchScore: 88, aiFallbackUsed: false });
    expect(snapshot.createdAt?.getUTCFullYear()).toBe(2026);
  });
});
