import { SCENE_PARTNER_QUERY_DEFAULTS } from '../../../domain/constants/scene-partner.constants';
import {
  AdminGetScenariosFilters,
  PaginatedAdminScenariosFacadeResult,
  ScenePartnerAnalyticsFacadeDto,
} from '../../interfaces/scene-partner-admin-facade.interface';
import {
  IGetAdminScenariosUseCase,
  IGetScenePartnerAnalyticsUseCase,
} from '../../interfaces/scene-partner-admin.use-cases.interface';
import { GetScenePartnerDashboardMetricsUseCase } from '../get-scene-partner-dashboard-metrics.use-case';

describe('GetScenePartnerDashboardMetricsUseCase', () => {
  it('computes activeSessions from analytics and scenario counts', async () => {
    const mockAnalyticsUseCase: jest.Mocked<IGetScenePartnerAnalyticsUseCase> = {
      execute: jest.fn<Promise<ScenePartnerAnalyticsFacadeDto>, []>().mockResolvedValue({
        totalSessions: 42,
        completedSessions: 30,
        inProgressSessions: 8,
        pausedSessions: 4,
        completionRate: 71.4,
        coachingEnabledCount: 25,
        coachingDisabledCount: 17,
        coachingAdoptionRate: 59.5,
        genericCount: 20,
        matchBasedCount: 22,
        averageScore: 8.2,
        averageTurnCount: 6,
        topScenarios: [],
        categoryDistribution: [],
      }),
    };

    const mockScenariosUseCase: jest.Mocked<IGetAdminScenariosUseCase> = {
      execute: jest
        .fn<Promise<PaginatedAdminScenariosFacadeResult>, [AdminGetScenariosFilters]>()
        .mockImplementation((filters) =>
          Promise.resolve({
            data: [],
            total: filters.isActive ? 9 : 12,
            page: SCENE_PARTNER_QUERY_DEFAULTS.COUNT_ONLY_PAGE,
            limit: SCENE_PARTNER_QUERY_DEFAULTS.COUNT_ONLY_LIMIT,
          }),
        ),
    };

    const useCase = new GetScenePartnerDashboardMetricsUseCase(mockAnalyticsUseCase, mockScenariosUseCase);
    const result = await useCase.execute();

    expect(result).toEqual({
      totalScenarios: 12,
      activeScenarios: 9,
      totalSessions: 42,
      activeSessions: 12,
    });
  });
});
