import { UserDashboardMetricsSnapshot } from '../../domain/interfaces/user-repository.interface';
import { FacadeUserMetricsDto } from '../interfaces/user-metrics-facade.interface';

export class UserDashboardMetricsDtoMapper {
  public static toFacadeDto(snapshot: UserDashboardMetricsSnapshot): FacadeUserMetricsDto {
    return {
      totalUsers: snapshot.totalUsers,
      activeUsers: snapshot.activeUsers,
      suspendedUsers: snapshot.suspendedUsers,
      bannedUsers: snapshot.bannedUsers,
      kycVerifiedUsers: snapshot.kycVerifiedUsers,
      kycHeatmap: snapshot.kycHeatmap.map((day) => ({
        date: day.date,
        label: day.label,
        slots: [...day.slots],
      })),
      dailySignups14d: snapshot.dailySignups14d.map((point) => ({
        date: point.date,
        count: point.count,
      })),
    };
  }
}
