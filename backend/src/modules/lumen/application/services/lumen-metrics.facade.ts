import { Inject, Injectable } from '@nestjs/common';
import {
  GET_LUMEN_DASHBOARD_METRICS_USE_CASE,
  IGetLumenDashboardMetricsUseCase,
} from '../interfaces/get-lumen-dashboard-metrics.use-case.interface';
import { FacadeLumenMetricsDto, ILumenMetricsFacade } from '../interfaces/lumen-metrics-facade.interface';

@Injectable()
export class LumenMetricsFacade implements ILumenMetricsFacade {
  constructor(
    @Inject(GET_LUMEN_DASHBOARD_METRICS_USE_CASE)
    private readonly _getLumenDashboardMetricsUseCase: IGetLumenDashboardMetricsUseCase,
  ) {}

  async getDashboardMetrics(): Promise<FacadeLumenMetricsDto> {
    return this._getLumenDashboardMetricsUseCase.execute();
  }
}
