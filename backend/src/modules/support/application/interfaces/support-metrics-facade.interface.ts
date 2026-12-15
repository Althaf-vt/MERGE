export const SUPPORT_METRICS_FACADE = 'SUPPORT_METRICS_FACADE';

export interface FacadeSupportMetricsDto {
  readonly openTickets: number;
  readonly unassignedTickets: number;
  readonly slaBreachedTickets: number;
}

export interface ISupportMetricsFacade {
  getDashboardMetrics(): Promise<FacadeSupportMetricsDto>;
}
