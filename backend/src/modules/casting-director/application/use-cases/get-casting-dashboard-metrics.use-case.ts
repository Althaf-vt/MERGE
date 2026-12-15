import { Inject, Injectable } from '@nestjs/common';
import { CASTING_SESSION_POLICY } from '../../domain/constants/casting-session.constant';
import {
  CASTING_SESSION_REPOSITORY,
  CastingSessionDashboardDateRangeFilter,
  ICastingSessionRepository,
} from '../../domain/interfaces/casting-session-repository.interface';
import {
  FacadeCastingDirectorDateRangeDto,
  FacadeCastingDirectorMetricsDto,
} from '../interfaces/casting-director-metrics-facade.interface';
import { IGetCastingDashboardMetricsUseCase } from '../interfaces/get-casting-dashboard-metrics.use-case.interface';
import { CastingDirectorMetricsDtoMapper } from '../mappers/casting-director-metrics-dto.mapper';

@Injectable()
export class GetCastingDashboardMetricsUseCase implements IGetCastingDashboardMetricsUseCase {
  constructor(
    @Inject(CASTING_SESSION_REPOSITORY)
    private readonly _castingSessionRepository: ICastingSessionRepository,
  ) {}

  async execute(range?: FacadeCastingDirectorDateRangeDto): Promise<FacadeCastingDirectorMetricsDto> {
    const endDate = range ? new Date(range.endDate.getTime()) : new Date();
    const startDate = range
      ? new Date(range.startDate.getTime())
      : new Date(
          endDate.getTime() - CASTING_SESSION_POLICY.DASHBOARD_METRICS_WINDOW_DAYS * CASTING_SESSION_POLICY.MS_PER_DAY,
        );
    const dateRange: CastingSessionDashboardDateRangeFilter = { startDate, endDate };

    const snapshot = await this._castingSessionRepository.getDashboardMetrics(dateRange);
    return CastingDirectorMetricsDtoMapper.toFacadeDto(snapshot);
  }
}
