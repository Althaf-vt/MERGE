import {
  FacadeAdminModerationQueuesDto,
  FacadeAdminTeamAuditMetricsDto,
} from '../../../admin/application/interfaces/admin-metrics-facade.interface';
import { FacadeBillingMetricsDto } from '../../../billing/application/interfaces/billing-metrics-facade.interface';
import { FacadeCastingDirectorMetricsDto } from '../../../casting-director/application/interfaces/casting-director-metrics-facade.interface';
import { FacadeChatDashboardMetricsDto } from '../../../chat/application/interfaces/chat-metrics-facade.interface';
import { FacadeConnectionsDashboardMetricsDto } from '../../../connections/application/interfaces/connections-metrics-facade.interface';
import { FacadeLumenMetricsDto } from '../../../lumen/application/interfaces/lumen-metrics-facade.interface';
import { FacadeReportsMetricsDto } from '../../../reports/application/interfaces/reports-metrics-facade.interface';
import { FacadeScenePartnerMetricsDto } from '../../../scene-partner/application/interfaces/scene-partner-metrics-facade.interface';
import { FacadeSupportMetricsDto } from '../../../support/application/interfaces/support-metrics-facade.interface';
import { FacadeSystemSettingsPlatformStatusDto } from '../../../system-settings/application/interfaces/system-settings-metrics-facade.interface';
import { FacadeUserMetricsDto } from '../../../users/application/interfaces/user-metrics-facade.interface';
import { DashboardDateRange } from '../../domain/value-objects/dashboard-date-range.vo';
import {
  AdminDashboardAppliedRangeDto,
  AdminDashboardOverviewResponseDto,
  AdminRevenueMetricsResponseDto,
} from '../dtos/admin-dashboard.dto';

export interface AdminDashboardOverviewSource {
  readonly users: FacadeUserMetricsDto;
  readonly queues: FacadeAdminModerationQueuesDto;
  readonly scenePartner: FacadeScenePartnerMetricsDto;
  readonly support: FacadeSupportMetricsDto;
  readonly reports: FacadeReportsMetricsDto;
  readonly lumen: FacadeLumenMetricsDto;
  readonly connections: FacadeConnectionsDashboardMetricsDto;
  readonly chat: FacadeChatDashboardMetricsDto;
  readonly castingDirector: FacadeCastingDirectorMetricsDto;
  readonly adminTeam: FacadeAdminTeamAuditMetricsDto;
  readonly platformControls: FacadeSystemSettingsPlatformStatusDto;
  readonly dateRange: DashboardDateRange;
  readonly generatedAt: Date;
}

export class AdminDashboardDtoMapper {
  public static toAppliedRangeDto(dateRange: DashboardDateRange): AdminDashboardAppliedRangeDto {
    return {
      timeframe: dateRange.timeframe,
      from: dateRange.startDate.toISOString(),
      to: dateRange.endDate.toISOString(),
    };
  }

  public static toOverviewResponseDto(source: AdminDashboardOverviewSource): AdminDashboardOverviewResponseDto {
    return {
      users: source.users,
      queues: source.queues,
      scenePartner: source.scenePartner,
      support: source.support,
      reports: source.reports,
      lumen: source.lumen,
      connections: source.connections,
      chat: source.chat,
      castingDirector: source.castingDirector,
      adminTeam: source.adminTeam,
      platformControls: source.platformControls,
      appliedRange: this.toAppliedRangeDto(source.dateRange),
      generatedAt: source.generatedAt,
    };
  }

  public static toRevenueResponseDto(
    metrics: FacadeBillingMetricsDto,
    dateRange: DashboardDateRange,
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
      recentRevenueInRange: metrics.recentRevenueInRange ?? metrics.recentRevenue30d,
      revenueTrend: metrics.revenueTrend ?? [],
      recentTransactions: metrics.recentTransactions ?? [],
      appliedRange: this.toAppliedRangeDto(dateRange),
      generatedAt,
    };
  }
}
