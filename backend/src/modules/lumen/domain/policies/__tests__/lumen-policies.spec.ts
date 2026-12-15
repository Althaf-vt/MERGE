import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { LumenCandidatePoolItem, LumenViewerAlignmentAttributes } from '../../interfaces/lumen-reverse-fit.types';
import { LumenReverseFitPolicy } from '../lumen-reverse-fit.policy';
import { LumenSchedulePolicy } from '../lumen-schedule.policy';

describe('LumenReverseFitPolicy', () => {
  const viewer: LumenViewerAlignmentAttributes = {
    relationshipGoal: 'LONG_TERM',
    openToAdoption: 'YES',
    immigrationReady: 'OPEN',
  };

  it('filters out non-mutual candidates and tie-breaks within tolerance by shared alignment', () => {
    const candidates: LumenCandidatePoolItem[] = [
      {
        id: 'c-non-mutual',
        matchScore: 98,
        relationshipGoal: 'LONG_TERM',
        openToAdoption: 'YES',
        immigrationReady: 'OPEN',
      },
      {
        id: 'c-high-no-align',
        matchScore: 92,
        relationshipGoal: 'CASUAL',
        openToAdoption: 'NO',
        immigrationReady: 'NO',
      },
      {
        id: 'c-tie-aligned',
        matchScore: 89,
        relationshipGoal: 'LONG_TERM',
        openToAdoption: 'YES',
        immigrationReady: 'OPEN',
      },
    ];

    const result = LumenReverseFitPolicy.selectBestMutualCandidate(
      viewer,
      candidates,
      (candidate) => candidate.id !== 'c-non-mutual',
    );

    expect(result).not.toBeNull();
    expect(result?.winner.id).toBe('c-tie-aligned');
    expect(result?.sharedAlignmentCount).toBe(3);
    expect(result?.eligibleMutualCount).toBe(2);
  });

  it('breaks ties by matchScore when sharedAlignmentCount is equal', () => {
    const candidates: LumenCandidatePoolItem[] = [
      { id: 'c-lower', matchScore: 86, relationshipGoal: 'LONG_TERM', openToAdoption: 'YES', immigrationReady: 'OPEN' },
      {
        id: 'c-higher',
        matchScore: 90,
        relationshipGoal: 'LONG_TERM',
        openToAdoption: 'YES',
        immigrationReady: 'OPEN',
      },
    ];

    const result = LumenReverseFitPolicy.selectBestMutualCandidate(viewer, candidates, () => true);
    expect(result?.winner.id).toBe('c-higher');
  });

  it('returns null when zero mutual candidates pass reverse fit', () => {
    const candidates: LumenCandidatePoolItem[] = [
      { id: 'c-1', matchScore: 90, relationshipGoal: 'LONG_TERM', openToAdoption: 'YES', immigrationReady: 'OPEN' },
    ];

    const result = LumenReverseFitPolicy.selectBestMutualCandidate(viewer, candidates, () => false);
    expect(result).toBeNull();
  });
});

describe('LumenSchedulePolicy', () => {
  it('converts local waking hours in Asia/Kolkata to UTC hours accurately and falls back on invalid timezone', () => {
    const sampleDate = new Date('2026-12-15T06:00:00.000Z');
    expect(LumenSchedulePolicy.localHourToUtcHour(9, sampleDate, 'Asia/Kolkata')).toBe(3);
    expect(LumenSchedulePolicy.localHourToUtcHour(22, sampleDate, 'Asia/Kolkata')).toBe(16);
    expect(LumenSchedulePolicy.resolveValidTimezone('Invalid/Zone')).toBe('UTC');
    expect(() => LumenSchedulePolicy.getLocalClockParts(new Date('invalid'), 'UTC')).toThrow(DomainException);
  });

  it('handles DST spring-forward transitions accurately when planning at 00:30 local time', () => {
    // 2026-03-08 00:30 EST (UTC-5) -> 05:30 UTC; at 02:00 local America/New_York springs forward to EDT (UTC-4)
    const dstMorning = new Date('2026-03-08T05:30:00.000Z');
    expect(LumenSchedulePolicy.localHourToUtcHour(9, dstMorning, 'America/New_York')).toBe(13); // 09:00 EDT = 13:00 UTC
    expect(LumenSchedulePolicy.localHourToUtcHour(22, dstMorning, 'America/New_York')).toBe(2); // 22:00 EDT = 02:00 UTC
  });

  it('resets daily schedule on a new local date and picks targetQuota slots within waking hours', () => {
    const now = new Date('2026-12-15T01:00:00.000Z');
    const result = LumenSchedulePolicy.reconcileDailySchedule({
      timezone: 'Asia/Kolkata',
      targetQuota: 5,
      generatedToday: 1,
      existingDailyMatchHours: [10],
      lastLumenResetLocalDate: '2026-12-14',
      now,
      randomFn: () => 0.5,
    });

    expect(result.resetDailyCounter).toBe(true);
    expect(result.localDate).toBe('2026-12-15');
    expect(result.dailyMatchHours).toHaveLength(5);
    result.dailyMatchHours.forEach((hour) => {
      expect(hour).toBeGreaterThanOrEqual(3);
      expect(hour).toBeLessThanOrEqual(16);
    });
  });

  it('schedules remaining mid-day slots without scheduling the current UTC hour', () => {
    const now = new Date('2026-12-15T08:00:00.000Z'); // 13:30 IST (current UTC hour = 8)
    const result = LumenSchedulePolicy.reconcileDailySchedule({
      timezone: 'Asia/Kolkata',
      targetQuota: 5,
      generatedToday: 1,
      existingDailyMatchHours: [10],
      lastLumenResetLocalDate: '2026-12-15',
      now,
      randomFn: () => 0.25,
    });

    expect(result.resetDailyCounter).toBe(false);
    expect(result.dailyMatchHours).toContain(10);
    expect(result.dailyMatchHours).not.toContain(8);
    expect(result.dailyMatchHours).toHaveLength(4);
  });
});
