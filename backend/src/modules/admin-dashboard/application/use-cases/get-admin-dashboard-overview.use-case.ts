import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_FACADE, IAdminFacade } from '../../../admin/application/interfaces/admin-facade.interface';
import {
  ILumenMetricsFacade,
  LUMEN_METRICS_FACADE,
} from '../../../lumen/application/interfaces/lumen-metrics-facade.interface';
import {
  IReportsMetricsFacade,
  REPORTS_METRICS_FACADE,
} from '../../../reports/application/interfaces/reports-metrics-facade.interface';
import {
  IScenePartnerAdminFacade,
  SCENE_PARTNER_ADMIN_FACADE,
} from '../../../scene-partner/application/interfaces/scene-partner-admin-facade.interface';
import {
  ISupportMetricsFacade,
  SUPPORT_METRICS_FACADE,
} from '../../../support/application/interfaces/support-metrics-facade.interface';
import {
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../../../users/application/interfaces/user-management-facade.interface';
import { ADMIN_DASHBOARD_QUERY_DEFAULTS } from '../../domain/constants/admin-dashboard.constants';
import { AdminDashboardOverviewResponseDto } from '../dtos/admin-dashboard.dto';
import { IGetAdminDashboardOverviewUseCase } from '../interfaces/admin-dashboard.use-cases.interface';
import { AdminDashboardDtoMapper } from '../mappers/admin-dashboard-dto.mapper';

@Injectable()
export class GetAdminDashboardOverviewUseCase implements IGetAdminDashboardOverviewUseCase {
  constructor(
    @Inject(USER_MANAGEMENT_FACADE)
    private readonly _userManagementFacade: IUserManagementFacade,
    @Inject(ADMIN_FACADE)
    private readonly _adminFacade: IAdminFacade,
    @Inject(SCENE_PARTNER_ADMIN_FACADE)
    private readonly _scenePartnerAdminFacade: IScenePartnerAdminFacade,
    @Inject(SUPPORT_METRICS_FACADE)
    private readonly _supportMetricsFacade: ISupportMetricsFacade,
    @Inject(REPORTS_METRICS_FACADE)
    private readonly _reportsMetricsFacade: IReportsMetricsFacade,
    @Inject(LUMEN_METRICS_FACADE)
    private readonly _lumenMetricsFacade: ILumenMetricsFacade,
  ) {}

  async execute(): Promise<AdminDashboardOverviewResponseDto> {
    const [users, queues, scenePartnerAnalytics, allScenariosResult, activeScenariosResult, support, reports, lumen] =
      await Promise.all([
        this._userManagementFacade.getDashboardMetrics(),
        this._adminFacade.getModerationQueueMetrics(),
        this._scenePartnerAdminFacade.getAnalytics(),
        this._scenePartnerAdminFacade.getScenarios({
          page: ADMIN_DASHBOARD_QUERY_DEFAULTS.COUNT_ONLY_PAGE,
          limit: ADMIN_DASHBOARD_QUERY_DEFAULTS.COUNT_ONLY_LIMIT,
        }),
        this._scenePartnerAdminFacade.getScenarios({
          isActive: true,
          page: ADMIN_DASHBOARD_QUERY_DEFAULTS.COUNT_ONLY_PAGE,
          limit: ADMIN_DASHBOARD_QUERY_DEFAULTS.COUNT_ONLY_LIMIT,
        }),
        this._supportMetricsFacade.getDashboardMetrics(),
        this._reportsMetricsFacade.getDashboardMetrics(),
        this._lumenMetricsFacade.getDashboardMetrics(),
      ]);

    return AdminDashboardDtoMapper.toOverviewResponseDto({
      users,
      queues,
      scenePartnerAnalytics,
      totalScenarios: allScenariosResult.total,
      activeScenarios: activeScenariosResult.total,
      support,
      reports,
      lumen,
      generatedAt: new Date(),
    });
  }
}
