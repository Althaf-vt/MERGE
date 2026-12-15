import { Inject, Injectable } from '@nestjs/common';
import {
  FacadeAdminDateRangeDto,
  FacadeAdminModerationQueuesDto,
  FacadeAdminSummaryDto,
  FacadeAdminTeamAuditMetricsDto,
  IAdminFacade,
} from '../interfaces/admin-facade.interface';
import {
  GET_ADMIN_TEAM_AUDIT_METRICS_USE_CASE,
  IGetAdminTeamAuditMetricsUseCase,
} from '../interfaces/get-admin-team-audit-metrics.use-case.interface';
import {
  GET_MODERATION_QUEUE_METRICS_USE_CASE,
  IGetModerationQueueMetricsUseCase,
} from '../interfaces/get-moderation-queue-metrics.use-case.interface';
import {
  GET_ADMIN_SUMMARIES_BY_IDS_USE_CASE,
  IGetAdminSummariesByIdsUseCase,
  IInvalidateAdminAuthCacheUseCase,
  INVALIDATE_ADMIN_AUTH_CACHE_USE_CASE,
  IRevokeAllAdminSessionsUseCase,
  REVOKE_ALL_ADMIN_SESSIONS_USE_CASE,
} from '../interfaces/admin-facade-use-cases.interface';

@Injectable()
export class AdminFacade implements IAdminFacade {
  constructor(
    @Inject(GET_ADMIN_SUMMARIES_BY_IDS_USE_CASE)
    private readonly _getAdminSummariesByIdsUseCase: IGetAdminSummariesByIdsUseCase,
    @Inject(INVALIDATE_ADMIN_AUTH_CACHE_USE_CASE)
    private readonly _invalidateAdminAuthCacheUseCase: IInvalidateAdminAuthCacheUseCase,
    @Inject(REVOKE_ALL_ADMIN_SESSIONS_USE_CASE)
    private readonly _revokeAllAdminSessionsUseCase: IRevokeAllAdminSessionsUseCase,
    @Inject(GET_MODERATION_QUEUE_METRICS_USE_CASE)
    private readonly _getModerationQueueMetricsUseCase: IGetModerationQueueMetricsUseCase,
    @Inject(GET_ADMIN_TEAM_AUDIT_METRICS_USE_CASE)
    private readonly _getAdminTeamAuditMetricsUseCase: IGetAdminTeamAuditMetricsUseCase,
  ) {}

  async getAdminSummariesByIds(adminIds: string[]): Promise<FacadeAdminSummaryDto[]> {
    return this._getAdminSummariesByIdsUseCase.execute(adminIds);
  }

  async invalidateAdminAuthCache(adminId: string): Promise<void> {
    return this._invalidateAdminAuthCacheUseCase.execute(adminId);
  }

  async revokeAllAdminSessions(adminId: string): Promise<void> {
    return this._revokeAllAdminSessionsUseCase.execute(adminId);
  }

  async getModerationQueueMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminModerationQueuesDto> {
    return this._getModerationQueueMetricsUseCase.execute(range);
  }

  async getTeamAndAuditMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminTeamAuditMetricsDto> {
    return this._getAdminTeamAuditMetricsUseCase.execute(range);
  }
}
