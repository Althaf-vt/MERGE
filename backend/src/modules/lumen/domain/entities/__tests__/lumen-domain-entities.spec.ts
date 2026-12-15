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

describe('LumenRecommendation & LumenActivityLog', () => {
  it('forbids self-recommendation and invalid match scores', () => {
    expect(() => new LumenRecommendation(buildValidProps({ candidateId: 'user-a' }))).toThrow(DomainException);
    expect(() => new LumenRecommendation(buildValidProps({ matchScore: 101 }))).toThrow(DomainException);
    expect(() => new LumenRecommendation(buildValidProps({ matchScore: -1 }))).toThrow(DomainException);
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

  it('rejects approval or discard after expiration or non-pending state', () => {
    const expiredRec = new LumenRecommendation(buildValidProps());
    const afterExpiry = new Date('2026-12-18T00:00:00.000Z');

    try {
      expiredRec.discard(afterExpiry);
      fail('Expected LumenRecommendation to reject expired discard');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.LUMEN_RECOMMENDATION_EXPIRED);
    }

    const discardedRec = new LumenRecommendation(buildValidProps());
    discardedRec.discard(new Date('2026-12-15T14:00:00.000Z'));
    expect(discardedRec.status).toBe(LumenRecommendationStatus.DISCARDED);
    expect(() => discardedRec.markExpired()).toThrow(DomainException);
  });

  it('creates immutable LumenActivityLog snapshots', () => {
    const log = new LumenActivityLog({
      id: 'log-1',
      userId: 'user-a',
      candidateId: 'user-b',
      eventType: LumenActivityEventType.GENERATED,
      metadata: { matchScore: 88, aiFallbackUsed: false },
    });

    const snapshot = log.toJSON();
    expect(snapshot.eventType).toBe(LumenActivityEventType.GENERATED);
    expect(snapshot.metadata).toEqual({ matchScore: 88, aiFallbackUsed: false });
  });
});
