export const CONNECTIONS_METRICS_FACADE = 'CONNECTIONS_METRICS_FACADE';

export interface FacadeConnectionsDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeConnectionsDashboardMetricsDto {
  readonly totalMatches: number;
  readonly pendingRequests: number;
  readonly priorityIntrosSent: number;
  readonly acceptedInRange: number;
  readonly declinedInRange: number;
}

export interface IConnectionsMetricsFacade {
  getDashboardMetrics(range?: FacadeConnectionsDateRangeDto): Promise<FacadeConnectionsDashboardMetricsDto>;
}
