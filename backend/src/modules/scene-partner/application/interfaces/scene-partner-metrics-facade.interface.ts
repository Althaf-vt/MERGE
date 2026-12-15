export const SCENE_PARTNER_METRICS_FACADE = 'SCENE_PARTNER_METRICS_FACADE';

export interface FacadeScenePartnerMetricsDto {
  readonly totalScenarios: number;
  readonly activeScenarios: number;
  readonly totalSessions: number;
  readonly activeSessions: number;
}

export interface IScenePartnerMetricsFacade {
  getDashboardMetrics(): Promise<FacadeScenePartnerMetricsDto>;
}
