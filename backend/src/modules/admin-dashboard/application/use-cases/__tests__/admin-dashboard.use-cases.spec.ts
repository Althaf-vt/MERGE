import { Test, TestingModule } from '@nestjs/testing';
import {
  ADMIN_METRICS_FACADE,
  IAdminMetricsFacade,
} from '../../../../admin/application/interfaces/admin-metrics-facade.interface';
import {
  BILLING_METRICS_FACADE,
  IBillingMetricsFacade,
} from '../../../../billing/application/interfaces/billing-metrics-facade.interface';
import {
  CASTING_DIRECTOR_METRICS_FACADE,
  ICastingDirectorMetricsFacade,
} from '../../../../casting-director/application/interfaces/casting-director-metrics-facade.interface';
import {
  CHAT_METRICS_FACADE,
  IChatMetricsFacade,
} from '../../../../chat/application/interfaces/chat-metrics-facade.interface';
import {
  CONNECTIONS_METRICS_FACADE,
  IConnectionsMetricsFacade,
} from '../../../../connections/application/interfaces/connections-metrics-facade.interface';
import {
  ILumenMetricsFacade,
  LUMEN_METRICS_FACADE,
} from '../../../../lumen/application/interfaces/lumen-metrics-facade.interface';
import {
  IReportsMetricsFacade,
  REPORTS_METRICS_FACADE,
} from '../../../../reports/application/interfaces/reports-metrics-facade.interface';
import {
  IScenePartnerMetricsFacade,
  SCENE_PARTNER_METRICS_FACADE,
} from '../../../../scene-partner/application/interfaces/scene-partner-metrics-facade.interface';
import {
  ISupportMetricsFacade,
  SUPPORT_METRICS_FACADE,
} from '../../../../support/application/interfaces/support-metrics-facade.interface';
import {
  ISystemSettingsMetricsFacade,
  SYSTEM_SETTINGS_METRICS_FACADE,
} from '../../../../system-settings/application/interfaces/system-settings-metrics-facade.interface';
import {
  IUserMetricsFacade,
  USER_METRICS_FACADE,
} from '../../../../users/application/interfaces/user-metrics-facade.interface';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_DASHBOARD_POLICY } from '../../../domain/constants/admin-dashboard.constants';
import { AdminDashboardTimeframe } from '../../../domain/enums/admin-dashboard-timeframe.enum';
import { DashboardDateRange } from '../../../domain/value-objects/dashboard-date-range.vo';
import { GetAdminDashboardOverviewUseCase } from '../get-admin-dashboard-overview.use-case';
import { GetAdminRevenueMetricsUseCase } from '../get-admin-revenue-metrics.use-case';

describe('AdminDashboard Use Cases', () => {
  const TEST_CURRENCY = 'INR';
  let overviewUseCase: GetAdminDashboardOverviewUseCase;
  let revenueUseCase: GetAdminRevenueMetricsUseCase;

  const mockUserFacade: jest.Mocked<IUserMetricsFacade> = {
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

  const mockAdminMetricsFacade: jest.Mocked<IAdminMetricsFacade> = {
    getModerationQueueMetrics: jest.fn().mockResolvedValue({
      pendingPhotoVerifications: 7,
      pendingKycEscalations: 3,
      dailyQueueHistory30d: [],
    }),
    getTeamAndAuditMetrics: jest.fn().mockResolvedValue({
      totalAdmins: 8,
      activeAdmins: 6,
      invitedAdmins: 1,
      suspendedAdmins: 1,
      supportAvailableAdmins: 3,
      auditEventsInRange: 42,
    }),
  };

  const mockScenePartnerFacade: jest.Mocked<IScenePartnerMetricsFacade> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      totalScenarios: 12,
      activeScenarios: 9,
      totalSessions: 42,
      activeSessions: 12,
    }),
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

  const mockBillingFacade: jest.Mocked<IBillingMetricsFacade> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      currency: TEST_CURRENCY,
      totalRevenue: 150000,
      subscriptionRevenue: 110000,
      creditPackRevenue: 40000,
      activeSubscriptions: 54,
      totalTransactions: 310,
      successfulTransactions: 295,
      recentRevenue30d: 45000,
      recentRevenueInRange: 45000,
      revenueTrend: [],
      recentTransactions: [],
    }),
  };

  const getConnectionsMetricsMock = jest.fn().mockResolvedValue({
    totalMatches: 88,
    pendingRequests: 12,
    priorityIntrosSent: 19,
    acceptedInRange: 21,
    declinedInRange: 4,
  });

  const mockConnectionsFacade: jest.Mocked<IConnectionsMetricsFacade> = {
    getDashboardMetrics: getConnectionsMetricsMock,
  };

  const getChatMetricsMock = jest.fn().mockResolvedValue({
    activeConversations: 64,
    pendingMessageRequests: 9,
    messagesInRange: 420,
    totalCallSessions: 31,
    callsInRange: 11,
  });

  const mockChatFacade: jest.Mocked<IChatMetricsFacade> = {
    getDashboardMetrics: getChatMetricsMock,
  };

  const mockCastingDirectorFacade: jest.Mocked<ICastingDirectorMetricsFacade> = {
    getDashboardMetrics: jest.fn().mockResolvedValue({
      totalSessions: 50,
      completedSessions: 41,
      inProgressSessions: 9,
      completedInRange: 14,
    }),
  };

  const mockSystemSettingsFacade: jest.Mocked<ISystemSettingsMetricsFacade> = {
    getDashboardPlatformStatus: jest.fn().mockResolvedValue({
      maintenanceMode: false,
      allowRegistrations: true,
      subscriptionsEnabled: true,
      priorityCreditsEnabled: true,
      lumenEnabled: true,
      scenePartnerEnabled: true,
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetAdminDashboardOverviewUseCase,
        GetAdminRevenueMetricsUseCase,
        { provide: USER_METRICS_FACADE, useValue: mockUserFacade },
        { provide: ADMIN_METRICS_FACADE, useValue: mockAdminMetricsFacade },
        { provide: SCENE_PARTNER_METRICS_FACADE, useValue: mockScenePartnerFacade },
        { provide: SUPPORT_METRICS_FACADE, useValue: mockSupportFacade },
        { provide: REPORTS_METRICS_FACADE, useValue: mockReportsFacade },
        { provide: LUMEN_METRICS_FACADE, useValue: mockLumenFacade },
        { provide: CONNECTIONS_METRICS_FACADE, useValue: mockConnectionsFacade },
        { provide: CHAT_METRICS_FACADE, useValue: mockChatFacade },
        { provide: CASTING_DIRECTOR_METRICS_FACADE, useValue: mockCastingDirectorFacade },
        { provide: SYSTEM_SETTINGS_METRICS_FACADE, useValue: mockSystemSettingsFacade },
        { provide: BILLING_METRICS_FACADE, useValue: mockBillingFacade },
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
    expect(result.connections).toEqual({
      totalMatches: 88,
      pendingRequests: 12,
      priorityIntrosSent: 19,
      acceptedInRange: 21,
      declinedInRange: 4,
    });
    expect(result.chat).toEqual({
      activeConversations: 64,
      pendingMessageRequests: 9,
      messagesInRange: 420,
      totalCallSessions: 31,
      callsInRange: 11,
    });
    expect(result.castingDirector).toEqual({
      totalSessions: 50,
      completedSessions: 41,
      inProgressSessions: 9,
      completedInRange: 14,
    });
    expect(result.adminTeam).toEqual({
      totalAdmins: 8,
      activeAdmins: 6,
      invitedAdmins: 1,
      suspendedAdmins: 1,
      supportAvailableAdmins: 3,
      auditEventsInRange: 42,
    });
    expect(result.platformControls).toEqual({
      maintenanceMode: false,
      allowRegistrations: true,
      subscriptionsEnabled: true,
      priorityCreditsEnabled: true,
      lumenEnabled: true,
      scenePartnerEnabled: true,
    });
    expect(result.appliedRange.timeframe).toBe(AdminDashboardTimeframe.THIRTY_DAYS);
    expect(result.generatedAt).toBeInstanceOf(Date);
  });

  it('forwards resolved preset timeframe range to range-aware facades', async () => {
    const result = await overviewUseCase.execute({ timeframe: AdminDashboardTimeframe.SEVEN_DAYS });

    expect(result.appliedRange.timeframe).toBe(AdminDashboardTimeframe.SEVEN_DAYS);
    expect(getConnectionsMetricsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: expect.any(Date) as Date,
        endDate: expect.any(Date) as Date,
      }),
    );
    expect(getChatMetricsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        startDate: expect.any(Date) as Date,
        endDate: expect.any(Date) as Date,
      }),
    );
  });

  it('returns revenue metrics from billing metrics facade with appliedRange', async () => {
    const result = await revenueUseCase.execute({ from: '2026-12-01', to: '2026-12-10' });

    expect(result.currency).toBe(TEST_CURRENCY);
    expect(result.totalRevenue).toBe(150000);
    expect(result.subscriptionRevenue).toBe(110000);
    expect(result.creditPackRevenue).toBe(40000);
    expect(result.activeSubscriptions).toBe(54);
    expect(result.totalTransactions).toBe(310);
    expect(result.successfulTransactions).toBe(295);
    expect(result.recentRevenue30d).toBe(45000);
    expect(result.recentRevenueInRange).toBe(45000);
    expect(result.revenueTrend).toEqual([]);
    expect(result.recentTransactions).toEqual([]);
    expect(result.appliedRange.timeframe).toBe(ADMIN_DASHBOARD_POLICY.CUSTOM_TIMEFRAME_LABEL);
    expect(result.generatedAt).toBeInstanceOf(Date);
  });

  it('clamps custom date range to MAX_RANGE_DAYS and rejects inverted ranges', () => {
    const clamped = DashboardDateRange.fromFilter({ from: '2026-01-01', to: '2026-12-15' });
    expect(clamped.days).toBe(ADMIN_DASHBOARD_POLICY.MAX_RANGE_DAYS);

    expect(() => DashboardDateRange.fromFilter({ from: '2026-12-15', to: '2026-12-01' })).toThrow(DomainException);
  });
});
