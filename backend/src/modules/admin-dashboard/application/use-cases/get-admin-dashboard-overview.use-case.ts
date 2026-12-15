import { Inject, Injectable } from '@nestjs/common';
import {
  ADMIN_METRICS_FACADE,
  IAdminMetricsFacade,
} from '../../../admin/application/interfaces/admin-metrics-facade.interface';
import {
  CASTING_DIRECTOR_METRICS_FACADE,
  ICastingDirectorMetricsFacade,
} from '../../../casting-director/application/interfaces/casting-director-metrics-facade.interface';
import {
  CHAT_METRICS_FACADE,
  IChatMetricsFacade,
} from '../../../chat/application/interfaces/chat-metrics-facade.interface';
import {
  CONNECTIONS_METRICS_FACADE,
  IConnectionsMetricsFacade,
} from '../../../connections/application/interfaces/connections-metrics-facade.interface';
import {
  ILumenMetricsFacade,
  LUMEN_METRICS_FACADE,
} from '../../../lumen/application/interfaces/lumen-metrics-facade.interface';
import {
  IReportsMetricsFacade,
  REPORTS_METRICS_FACADE,
} from '../../../reports/application/interfaces/reports-metrics-facade.interface';
import {
  IScenePartnerMetricsFacade,
  SCENE_PARTNER_METRICS_FACADE,
} from '../../../scene-partner/application/interfaces/scene-partner-metrics-facade.interface';
import {
  ISupportMetricsFacade,
  SUPPORT_METRICS_FACADE,
} from '../../../support/application/interfaces/support-metrics-facade.interface';
import {
  ISystemSettingsMetricsFacade,
  SYSTEM_SETTINGS_METRICS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-metrics-facade.interface';
import {
  IUserMetricsFacade,
  USER_METRICS_FACADE,
} from '../../../users/application/interfaces/user-metrics-facade.interface';
import { DashboardDateRange } from '../../domain/value-objects/dashboard-date-range.vo';
import { AdminDashboardFilterQueryDto } from '../dtos/admin-dashboard-filter.dto';
import { AdminDashboardOverviewResponseDto } from '../dtos/admin-dashboard.dto';
import { IGetAdminDashboardOverviewUseCase } from '../interfaces/admin-dashboard.use-cases.interface';
import { AdminDashboardDtoMapper } from '../mappers/admin-dashboard-dto.mapper';

@Injectable()
export class GetAdminDashboardOverviewUseCase implements IGetAdminDashboardOverviewUseCase {
  constructor(
    @Inject(USER_METRICS_FACADE)
    private readonly _userMetricsFacade: IUserMetricsFacade,
    @Inject(ADMIN_METRICS_FACADE)
    private readonly _adminMetricsFacade: IAdminMetricsFacade,
    @Inject(SCENE_PARTNER_METRICS_FACADE)
    private readonly _scenePartnerMetricsFacade: IScenePartnerMetricsFacade,
    @Inject(SUPPORT_METRICS_FACADE)
    private readonly _supportMetricsFacade: ISupportMetricsFacade,
    @Inject(REPORTS_METRICS_FACADE)
    private readonly _reportsMetricsFacade: IReportsMetricsFacade,
    @Inject(LUMEN_METRICS_FACADE)
    private readonly _lumenMetricsFacade: ILumenMetricsFacade,
    @Inject(CONNECTIONS_METRICS_FACADE)
    private readonly _connectionsMetricsFacade: IConnectionsMetricsFacade,
    @Inject(CHAT_METRICS_FACADE)
    private readonly _chatMetricsFacade: IChatMetricsFacade,
    @Inject(CASTING_DIRECTOR_METRICS_FACADE)
    private readonly _castingDirectorMetricsFacade: ICastingDirectorMetricsFacade,
    @Inject(SYSTEM_SETTINGS_METRICS_FACADE)
    private readonly _systemSettingsMetricsFacade: ISystemSettingsMetricsFacade,
  ) {}

  async execute(filter?: AdminDashboardFilterQueryDto): Promise<AdminDashboardOverviewResponseDto> {
    const dateRange = DashboardDateRange.fromFilter(filter);
    const rangeFilter = { startDate: dateRange.startDate, endDate: dateRange.endDate };

    const [
      users,
      queues,
      scenePartner,
      support,
      reports,
      lumen,
      connections,
      chat,
      castingDirector,
      adminTeam,
      platformControls,
    ] = await Promise.all([
      this._userMetricsFacade.getDashboardMetrics(rangeFilter),
      this._adminMetricsFacade.getModerationQueueMetrics(rangeFilter),
      this._scenePartnerMetricsFacade.getDashboardMetrics(),
      this._supportMetricsFacade.getDashboardMetrics(),
      this._reportsMetricsFacade.getDashboardMetrics(),
      this._lumenMetricsFacade.getDashboardMetrics(),
      this._connectionsMetricsFacade.getDashboardMetrics(rangeFilter),
      this._chatMetricsFacade.getDashboardMetrics(rangeFilter),
      this._castingDirectorMetricsFacade.getDashboardMetrics(rangeFilter),
      this._adminMetricsFacade.getTeamAndAuditMetrics(rangeFilter),
      this._systemSettingsMetricsFacade.getDashboardPlatformStatus(),
    ]);

    return AdminDashboardDtoMapper.toOverviewResponseDto({
      users,
      queues,
      scenePartner,
      support,
      reports,
      lumen,
      connections,
      chat,
      castingDirector,
      adminTeam,
      platformControls,
      dateRange,
      generatedAt: new Date(),
    });
  }
}
