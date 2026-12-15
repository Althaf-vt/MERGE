import { FacadeScenePartnerMetricsDto } from './scene-partner-metrics-facade.interface';

export const GET_SCENE_PARTNER_DASHBOARD_METRICS_USE_CASE = 'GET_SCENE_PARTNER_DASHBOARD_METRICS_USE_CASE';

export interface IGetScenePartnerDashboardMetricsUseCase {
  execute(): Promise<FacadeScenePartnerMetricsDto>;
}
