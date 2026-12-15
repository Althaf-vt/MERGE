import { UserDashboardMetricsSnapshot } from '../../domain/interfaces/user-repository.interface';
import { FacadeUserDashboardMetricsDto } from '../interfaces/user-management-facade.interface';

export class UserDashboardMetricsDtoMapper {
  public static toFacadeDto(snapshot: UserDashboardMetricsSnapshot): FacadeUserDashboardMetricsDto {
    return {
      totalUsers: snapshot.totalUsers,
      activeUsers: snapshot.activeUsers,
      suspendedUsers: snapshot.suspendedUsers,
      bannedUsers: snapshot.bannedUsers,
      kycVerifiedUsers: snapshot.kycVerifiedUsers,
    };
  }
}
