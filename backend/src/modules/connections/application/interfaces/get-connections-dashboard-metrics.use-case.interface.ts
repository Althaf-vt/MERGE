import {
  FacadeConnectionsDashboardMetricsDto,
  FacadeConnectionsDateRangeDto,
} from './connections-metrics-facade.interface';

export const GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE = 'GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE';

export interface IGetConnectionsDashboardMetricsUseCase {
  execute(range?: FacadeConnectionsDateRangeDto): Promise<FacadeConnectionsDashboardMetricsDto>;
}
