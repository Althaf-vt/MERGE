import { CastingSessionDashboardMetricsSnapshot } from '../../domain/interfaces/casting-session-repository.interface';
import { FacadeCastingDirectorMetricsDto } from '../interfaces/casting-director-metrics-facade.interface';

export class CastingDirectorMetricsDtoMapper {
  public static toFacadeDto(snapshot: CastingSessionDashboardMetricsSnapshot): FacadeCastingDirectorMetricsDto {
    return {
      totalSessions: snapshot.totalSessions,
      completedSessions: snapshot.completedSessions,
      inProgressSessions: snapshot.inProgressSessions,
      completedInRange: snapshot.completedInRange,
    };
  }
}
