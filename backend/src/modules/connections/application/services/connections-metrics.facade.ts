import { Inject, Injectable } from '@nestjs/common';
import {
  FacadeConnectionsDashboardMetricsDto,
  FacadeConnectionsDateRangeDto,
  IConnectionsMetricsFacade,
} from '../interfaces/connections-metrics-facade.interface';
import {
  GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE,
  IGetConnectionsDashboardMetricsUseCase,
} from '../interfaces/get-connections-dashboard-metrics.use-case.interface';

@Injectable()
export class ConnectionsMetricsFacade implements IConnectionsMetricsFacade {
  constructor(
    @Inject(GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE)
    private readonly _getConnectionsDashboardMetricsUseCase: IGetConnectionsDashboardMetricsUseCase,
  ) {}

  async getDashboardMetrics(range?: FacadeConnectionsDateRangeDto): Promise<FacadeConnectionsDashboardMetricsDto> {
    return this._getConnectionsDashboardMetricsUseCase.execute(range);
  }
}
