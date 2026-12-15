import { LumenRecommendationAnalyticsSummary } from '../../domain/interfaces/lumen-admin-query.types';
import { FacadeLumenMetricsDto } from '../interfaces/lumen-metrics-facade.interface';

export class LumenMetricsDtoMapper {
  public static toFacadeDto(summary: LumenRecommendationAnalyticsSummary): FacadeLumenMetricsDto {
    return {
      totalRecommendations: summary.totalRecommendations,
      pendingRecommendations: summary.pendingCount,
      approvedRecommendations: summary.approvedCount,
    };
  }
}
