import { FacadeReportsMetricsDto } from './reports-metrics-facade.interface';

export const GET_REPORTS_DASHBOARD_METRICS_USE_CASE = 'GET_REPORTS_DASHBOARD_METRICS_USE_CASE';

export interface IGetReportsDashboardMetricsUseCase {
  execute(): Promise<FacadeReportsMetricsDto>;
}
