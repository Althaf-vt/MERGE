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

  it('returns null when zero mutual candidates pass reverse fit', () => {
    const candidates: LumenCandidatePoolItem[] = [
      { id: 'c-1', matchScore: 90, relationshipGoal: 'LONG_TERM', openToAdoption: 'YES', immigrationReady: 'OPEN' },
    ];

    const result = LumenReverseFitPolicy.selectBestMutualCandidate(viewer, candidates, () => false);
    expect(result).toBeNull();
  });
});

describe('LumenSchedulePolicy', () => {
  it('converts local waking hours in Asia/Kolkata to UTC hours accurately', () => {
    const sampleDate = new Date('2026-12-15T06:00:00.000Z');
    expect(LumenSchedulePolicy.localHourToUtcHour(9, sampleDate, 'Asia/Kolkata')).toBe(3);
    expect(LumenSchedulePolicy.localHourToUtcHour(22, sampleDate, 'Asia/Kolkata')).toBe(16);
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

  it('schedules remaining mid-day slots without resetting counter on same local date', () => {
    const now = new Date('2026-12-15T08:00:00.000Z'); // 13:30 IST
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
    expect(result.dailyMatchHours).toHaveLength(4); // 5 target - 1 generatedToday = 4 total scheduled
  });
});
