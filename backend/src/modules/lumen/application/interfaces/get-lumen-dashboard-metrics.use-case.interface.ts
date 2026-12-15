import { FacadeLumenMetricsDto } from './lumen-metrics-facade.interface';

export const GET_LUMEN_DASHBOARD_METRICS_USE_CASE = 'GET_LUMEN_DASHBOARD_METRICS_USE_CASE';

export interface IGetLumenDashboardMetricsUseCase {
  execute(): Promise<FacadeLumenMetricsDto>;
}
