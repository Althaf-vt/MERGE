import { Inject, Injectable } from '@nestjs/common';
import {
  GET_REPORTS_DASHBOARD_METRICS_USE_CASE,
  IGetReportsDashboardMetricsUseCase,
} from '../interfaces/get-reports-dashboard-metrics.use-case.interface';
import { FacadeReportsMetricsDto, IReportsMetricsFacade } from '../interfaces/reports-metrics-facade.interface';

@Injectable()
export class ReportsMetricsFacade implements IReportsMetricsFacade {
  constructor(
    @Inject(GET_REPORTS_DASHBOARD_METRICS_USE_CASE)
    private readonly _getReportsDashboardMetricsUseCase: IGetReportsDashboardMetricsUseCase,
  ) {}

  async getDashboardMetrics(): Promise<FacadeReportsMetricsDto> {
    return this._getReportsDashboardMetricsUseCase.execute();
  }
}
