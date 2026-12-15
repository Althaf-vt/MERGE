import { FacadeSupportMetricsDto } from './support-metrics-facade.interface';

export const GET_SUPPORT_DASHBOARD_METRICS_USE_CASE = 'GET_SUPPORT_DASHBOARD_METRICS_USE_CASE';

export interface IGetSupportDashboardMetricsUseCase {
  execute(): Promise<FacadeSupportMetricsDto>;
}
