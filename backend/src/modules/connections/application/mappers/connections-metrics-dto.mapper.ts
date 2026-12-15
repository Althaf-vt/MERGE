import { ConnectionDashboardMetricsSnapshot } from '../../domain/interfaces/connection-repository.interface';
import { FacadeConnectionsDashboardMetricsDto } from '../interfaces/connections-metrics-facade.interface';

export class ConnectionsMetricsDtoMapper {
  public static toFacadeDto(
    snapshot: ConnectionDashboardMetricsSnapshot,
    priorityIntrosSent: number,
  ): FacadeConnectionsDashboardMetricsDto {
    return {
      totalMatches: snapshot.totalMatches,
      pendingRequests: snapshot.pendingRequests,
      priorityIntrosSent,
      acceptedInRange: snapshot.acceptedInRange,
      declinedInRange: snapshot.declinedInRange,
    };
  }
}
