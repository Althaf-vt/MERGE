import { Test, TestingModule } from '@nestjs/testing';
import { ADMIN_FACADE, IAdminFacade } from '../../../../admin/application/interfaces/admin-facade.interface';
import {
  BILLING_ADMIN_FACADE,
  IBillingAdminFacade,
} from '../../../../billing/application/interfaces/billing-facades.interface';
import {
  ILumenMetricsFacade,
  LUMEN_METRICS_FACADE,
} from '../../../../lumen/application/interfaces/lumen-metrics-facade.interface';
import {
  IReportsMetricsFacade,
  REPORTS_METRICS_FACADE,
} from '../../../../reports/application/interfaces/reports-metrics-facade.interface';
import {
  AdminGetScenariosFilters,
  IScenePartnerAdminFacade,
  SCENE_PARTNER_ADMIN_FACADE,
} from '../../../../scene-partner/application/interfaces/scene-partner-admin-facade.interface';
import {
  ISupportMetricsFacade,
  SUPPORT_METRICS_FACADE,
} from '../../../../support/application/interfaces/support-metrics-facade.interface';
import {
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../../../../users/application/interfaces/user-management-facade.interface';
import { GetAdminDashboardOverviewUseCase } from '../get-admin-dashboard-overview.use-case';
import { GetAdminRevenueMetricsUseCase } from '../get-admin-revenue-metrics.use-case';

describe('AdminDashboard Use Cases', () => {
  let overviewUseCase: GetAdminDashboardOverviewUseCase;
  let revenueUseCase: GetAdminRevenueMetricsUseCase;

  const mockUserFacade: jest.Mocked<Pick<IUserManagementFacade, 'getDashboardMetrics'>> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      totalUsers: 120,
      activeUsers: 110,
      suspendedUsers: 6,
      bannedUsers: 4,
      kycVerifiedUsers: 85,
      kycHeatmap: [],
      dailySignups14d: [],
    }),
  };

  const mockAdminFacade: jest.Mocked<Pick<IAdminFacade, 'getModerationQueueMetrics'>> = {
    getModerationQueueMetrics: jest.fn().mockResolvedValue({
      pendingPhotoVerifications: 7,
      pendingKycEscalations: 3,
      dailyQueueHistory30d: [],
    }),
  };

  const mockScenePartnerFacade: jest.Mocked<Pick<IScenePartnerAdminFacade, 'getAnalytics' | 'getScenarios'>> = {
    getAnalytics: jest.fn().mockResolvedValue({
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
    getScenarios: jest.fn().mockImplementation((filters: AdminGetScenariosFilters) =>
      Promise.resolve({
        items: [],
        total: filters.isActive ? 9 : 12,
        page: 1,
        limit: 1,
        totalPages: 1,
      }),
    ),
  };

  const mockSupportFacade: jest.Mocked<ISupportMetricsFacade> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      openTickets: 14,
      unassignedTickets: 5,
      slaBreachedTickets: 2,
    }),
  };

  const mockReportsFacade: jest.Mocked<IReportsMetricsFacade> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      openReports: 11,
      claimedReports: 4,
      resolvedReports: 29,
    }),
  };

  const mockLumenFacade: jest.Mocked<ILumenMetricsFacade> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      totalRecommendations: 200,
      pendingRecommendations: 45,
      approvedRecommendations: 130,
    }),
  };

  const mockBillingFacade: jest.Mocked<Pick<IBillingAdminFacade, 'getDashboardMetrics'>> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      currency: 'INR',
      totalRevenue: 150000,
      subscriptionRevenue: 110000,
      creditPackRevenue: 40000,
      activeSubscriptions: 54,
      totalTransactions: 310,
      successfulTransactions: 295,
      recentRevenue30d: 45000,
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetAdminDashboardOverviewUseCase,
        GetAdminRevenueMetricsUseCase,
        { provide: USER_MANAGEMENT_FACADE, useValue: mockUserFacade },
        { provide: ADMIN_FACADE, useValue: mockAdminFacade },
        { provide: SCENE_PARTNER_ADMIN_FACADE, useValue: mockScenePartnerFacade },
        { provide: SUPPORT_METRICS_FACADE, useValue: mockSupportFacade },
        { provide: REPORTS_METRICS_FACADE, useValue: mockReportsFacade },
        { provide: LUMEN_METRICS_FACADE, useValue: mockLumenFacade },
        { provide: BILLING_ADMIN_FACADE, useValue: mockBillingFacade },
      ],
    }).compile();

    overviewUseCase = module.get(GetAdminDashboardOverviewUseCase);
    revenueUseCase = module.get(GetAdminRevenueMetricsUseCase);
  });

  it('aggregates cross-module overview metrics via facades', async () => {
    const result = await overviewUseCase.execute();

    expect(result.users).toEqual({
      totalUsers: 120,
      activeUsers: 110,
      suspendedUsers: 6,
      bannedUsers: 4,
      kycVerifiedUsers: 85,
      kycHeatmap: [],
      dailySignups14d: [],
    });
    expect(result.queues).toEqual({
      pendingPhotoVerifications: 7,
      pendingKycEscalations: 3,
      dailyQueueHistory30d: [],
    });
    expect(result.scenePartner).toEqual({
      totalScenarios: 12,
      activeScenarios: 9,
      totalSessions: 42,
      activeSessions: 12,
    });
    expect(result.support).toEqual({
      openTickets: 14,
      unassignedTickets: 5,
      slaBreachedTickets: 2,
    });
    expect(result.reports).toEqual({
      openReports: 11,
      claimedReports: 4,
      resolvedReports: 29,
    });
    expect(result.lumen).toEqual({
      totalRecommendations: 200,
      pendingRecommendations: 45,
      approvedRecommendations: 130,
    });
    expect(result.generatedAt).toBeInstanceOf(Date);
  });

  it('returns revenue metrics from billing admin facade', async () => {
    const result = await revenueUseCase.execute();

    expect(result.currency).toBe('INR');
    expect(result.totalRevenue).toBe(150000);
    expect(result.subscriptionRevenue).toBe(110000);
    expect(result.creditPackRevenue).toBe(40000);
    expect(result.activeSubscriptions).toBe(54);
    expect(result.totalTransactions).toBe(310);
    expect(result.successfulTransactions).toBe(295);
    expect(result.recentRevenue30d).toBe(45000);
    expect(result.generatedAt).toBeInstanceOf(Date);
  });
});
