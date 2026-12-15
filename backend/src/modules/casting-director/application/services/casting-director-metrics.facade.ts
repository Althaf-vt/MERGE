import { Inject, Injectable } from '@nestjs/common';
import {
  FacadeCastingDirectorDateRangeDto,
  FacadeCastingDirectorMetricsDto,
  ICastingDirectorMetricsFacade,
} from '../interfaces/casting-director-metrics-facade.interface';
import {
  GET_CASTING_DASHBOARD_METRICS_USE_CASE,
  IGetCastingDashboardMetricsUseCase,
} from '../interfaces/get-casting-dashboard-metrics.use-case.interface';

@Injectable()
export class CastingDirectorMetricsFacade implements ICastingDirectorMetricsFacade {
  constructor(
    @Inject(GET_CASTING_DASHBOARD_METRICS_USE_CASE)
    private readonly _getCastingDashboardMetricsUseCase: IGetCastingDashboardMetricsUseCase,
  ) {}

  async getDashboardMetrics(range?: FacadeCastingDirectorDateRangeDto): Promise<FacadeCastingDirectorMetricsDto> {
    return this._getCastingDashboardMetricsUseCase.execute(range);
  }
}
