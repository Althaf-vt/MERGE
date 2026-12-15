import { Inject, Injectable } from '@nestjs/common';
import {
  FacadeAdminDateRangeDto,
  FacadeAdminModerationQueuesDto,
  FacadeAdminTeamAuditMetricsDto,
  IAdminMetricsFacade,
} from '../interfaces/admin-metrics-facade.interface';
import {
  GET_ADMIN_TEAM_AUDIT_METRICS_USE_CASE,
  IGetAdminTeamAuditMetricsUseCase,
} from '../interfaces/get-admin-team-audit-metrics.use-case.interface';
import {
  GET_MODERATION_QUEUE_METRICS_USE_CASE,
  IGetModerationQueueMetricsUseCase,
} from '../interfaces/get-moderation-queue-metrics.use-case.interface';

@Injectable()
export class AdminMetricsFacade implements IAdminMetricsFacade {
  constructor(
    @Inject(GET_MODERATION_QUEUE_METRICS_USE_CASE)
    private readonly _getModerationQueueMetricsUseCase: IGetModerationQueueMetricsUseCase,
    @Inject(GET_ADMIN_TEAM_AUDIT_METRICS_USE_CASE)
    private readonly _getAdminTeamAuditMetricsUseCase: IGetAdminTeamAuditMetricsUseCase,
  ) {}

  async getModerationQueueMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminModerationQueuesDto> {
    return this._getModerationQueueMetricsUseCase.execute(range);
  }

  async getTeamAndAuditMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminTeamAuditMetricsDto> {
    return this._getAdminTeamAuditMetricsUseCase.execute(range);
  }
}
