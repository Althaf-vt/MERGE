import { ScenePartnerAnalyticsFacadeDto } from '../interfaces/scene-partner-admin-facade.interface';
import { FacadeScenePartnerMetricsDto } from '../interfaces/scene-partner-metrics-facade.interface';

export class ScenePartnerMetricsDtoMapper {
  public static toFacadeDto(
    analytics: ScenePartnerAnalyticsFacadeDto,
    totalScenarios: number,
    activeScenarios: number,
  ): FacadeScenePartnerMetricsDto {
    return {
      totalScenarios,
      activeScenarios,
      totalSessions: analytics.totalSessions,
      activeSessions: analytics.inProgressSessions + analytics.pausedSessions,
    };
  }
}
