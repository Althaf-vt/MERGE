import {
  ConnectionDashboardDateRangeFilter,
  ConnectionDashboardMetricsSnapshot,
  IConnectionRepository,
} from '../../../domain/interfaces/connection-repository.interface';
import { IPriorityIntroRepository } from '../../../domain/interfaces/priority-intro-repository.interface';
import { GetConnectionsDashboardMetricsUseCase } from '../get-connections-dashboard-metrics.use-case';

describe('GetConnectionsDashboardMetricsUseCase', () => {
  it('aggregates connection and priority intro metrics in range', async () => {
    const range = {
      startDate: new Date('2026-12-01T00:00:00.000Z'),
      endDate: new Date('2026-12-15T23:59:59.999Z'),
    };

    const getDashboardMetricsMock = jest
      .fn<Promise<ConnectionDashboardMetricsSnapshot>, [ConnectionDashboardDateRangeFilter]>()
      .mockResolvedValue({
        totalMatches: 120,
        pendingRequests: 15,
        acceptedInRange: 24,
        declinedInRange: 5,
      });

    const countAllMock = jest.fn<Promise<number>, []>().mockResolvedValue(33);

    const mockConnectionRepo: Pick<IConnectionRepository, 'getDashboardMetrics'> = {
      getDashboardMetrics: getDashboardMetricsMock,
    };
    const mockPriorityIntroRepo: Pick<IPriorityIntroRepository, 'countAll'> = {
      countAll: countAllMock,
    };

    const useCase = new GetConnectionsDashboardMetricsUseCase(
      mockConnectionRepo as IConnectionRepository,
      mockPriorityIntroRepo as IPriorityIntroRepository,
    );

    const result = await useCase.execute(range);

    expect(result).toEqual({
      totalMatches: 120,
      pendingRequests: 15,
      priorityIntrosSent: 33,
      acceptedInRange: 24,
      declinedInRange: 5,
    });
    expect(getDashboardMetricsMock).toHaveBeenCalledWith(range);
  });
});
