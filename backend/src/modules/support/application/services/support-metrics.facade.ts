import { Inject, Injectable } from '@nestjs/common';
import {
  GET_SUPPORT_DASHBOARD_METRICS_USE_CASE,
  IGetSupportDashboardMetricsUseCase,
} from '../interfaces/get-support-dashboard-metrics.use-case.interface';
import { FacadeSupportMetricsDto, ISupportMetricsFacade } from '../interfaces/support-metrics-facade.interface';

@Injectable()
export class SupportMetricsFacade implements ISupportMetricsFacade {
  constructor(
    @Inject(GET_SUPPORT_DASHBOARD_METRICS_USE_CASE)
    private readonly _getSupportDashboardMetricsUseCase: IGetSupportDashboardMetricsUseCase,
  ) {}

  async getDashboardMetrics(): Promise<FacadeSupportMetricsDto> {
    return this._getSupportDashboardMetricsUseCase.execute();
  }
}
