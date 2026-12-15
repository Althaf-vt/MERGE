export const REPORTS_METRICS_FACADE = 'REPORTS_METRICS_FACADE';

export interface FacadeReportsMetricsDto {
  readonly openReports: number;
  readonly claimedReports: number;
  readonly resolvedReports: number;
}

export interface IReportsMetricsFacade {
  getDashboardMetrics(): Promise<FacadeReportsMetricsDto>;
}
