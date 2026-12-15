export const LUMEN_METRICS_FACADE = 'LUMEN_METRICS_FACADE';

export interface FacadeLumenMetricsDto {
  readonly totalRecommendations: number;
  readonly pendingRecommendations: number;
  readonly approvedRecommendations: number;
}

export interface ILumenMetricsFacade {
  getDashboardMetrics(): Promise<FacadeLumenMetricsDto>;
}
