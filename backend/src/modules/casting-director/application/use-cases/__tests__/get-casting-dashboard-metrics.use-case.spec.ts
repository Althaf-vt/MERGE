import {
  CastingSessionDashboardDateRangeFilter,
  CastingSessionDashboardMetricsSnapshot,
  ICastingSessionRepository,
} from '../../../domain/interfaces/casting-session-repository.interface';
import { GetCastingDashboardMetricsUseCase } from '../get-casting-dashboard-metrics.use-case';

describe('GetCastingDashboardMetricsUseCase', () => {
  it('returns casting session metrics in range', async () => {
    const range = {
      startDate: new Date('2026-12-01T00:00:00.000Z'),
      endDate: new Date('2026-12-15T23:59:59.999Z'),
    };

    const getDashboardMetricsMock = jest
      .fn<Promise<CastingSessionDashboardMetricsSnapshot>, [CastingSessionDashboardDateRangeFilter]>()
      .mockResolvedValue({
        totalSessions: 60,
        completedSessions: 45,
        inProgressSessions: 15,
        completedInRange: 18,
      });

    const mockCastingRepo: Pick<ICastingSessionRepository, 'getDashboardMetrics'> = {
      getDashboardMetrics: getDashboardMetricsMock,
    };

    const useCase = new GetCastingDashboardMetricsUseCase(mockCastingRepo as ICastingSessionRepository);

    const result = await useCase.execute(range);

    expect(result).toEqual({
      totalSessions: 60,
      completedSessions: 45,
      inProgressSessions: 15,
      completedInRange: 18,
    });
    expect(getDashboardMetricsMock).toHaveBeenCalledWith(range);
  });
});
