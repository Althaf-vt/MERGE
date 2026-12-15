import { FacadeAdminModerationQueuesDto } from '../../../admin/application/interfaces/admin-facade.interface';
import { FacadeBillingDashboardMetricsDto } from '../../../billing/application/interfaces/billing-facades.interface';
import { FacadeLumenMetricsDto } from '../../../lumen/application/interfaces/lumen-metrics-facade.interface';
import { FacadeReportsMetricsDto } from '../../../reports/application/interfaces/reports-metrics-facade.interface';
import { ScenePartnerAnalyticsFacadeDto } from '../../../scene-partner/application/interfaces/scene-partner-admin-facade.interface';
import { FacadeSupportMetricsDto } from '../../../support/application/interfaces/support-metrics-facade.interface';
import { FacadeUserDashboardMetricsDto } from '../../../users/application/interfaces/user-management-facade.interface';
import { AdminDashboardOverviewResponseDto, AdminRevenueMetricsResponseDto } from '../dtos/admin-dashboard.dto';

export interface AdminDashboardOverviewSource {
  readonly users: FacadeUserDashboardMetricsDto;
  readonly queues: FacadeAdminModerationQueuesDto;
  readonly scenePartnerAnalytics: ScenePartnerAnalyticsFacadeDto;
  readonly totalScenarios: number;
  readonly activeScenarios: number;
  readonly support: FacadeSupportMetricsDto;
  readonly reports: FacadeReportsMetricsDto;
  readonly lumen: FacadeLumenMetricsDto;
  readonly generatedAt: Date;
}

export class AdminDashboardDtoMapper {
  public static toOverviewResponseDto(source: AdminDashboardOverviewSource): AdminDashboardOverviewResponseDto {
    return {
      users: source.users,
      queues: source.queues,
      scenePartner: {
        totalScenarios: source.totalScenarios,
        activeScenarios: source.activeScenarios,
        totalSessions: source.scenePartnerAnalytics.totalSessions,
        activeSessions: source.scenePartnerAnalytics.inProgressSessions + source.scenePartnerAnalytics.pausedSessions,
      },
      support: source.support,
      reports: source.reports,
      lumen: source.lumen,
      generatedAt: source.generatedAt,
    };
  }

  public static toRevenueResponseDto(
    metrics: FacadeBillingDashboardMetricsDto,
    generatedAt: Date,
  ): AdminRevenueMetricsResponseDto {
    return {
      currency: metrics.currency,
      totalRevenue: metrics.totalRevenue,
      subscriptionRevenue: metrics.subscriptionRevenue,
      creditPackRevenue: metrics.creditPackRevenue,
      activeSubscriptions: metrics.activeSubscriptions,
      totalTransactions: metrics.totalTransactions,
      successfulTransactions: metrics.successfulTransactions,
      recentRevenue30d: metrics.recentRevenue30d,
      generatedAt,
    };
  }
}
