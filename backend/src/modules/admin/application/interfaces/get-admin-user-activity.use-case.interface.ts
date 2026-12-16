import { AdminUserActivitySnapshotDto } from './admin-user-activity-facade.interface';

export const GET_ADMIN_USER_ACTIVITY_USE_CASE = Symbol('GET_ADMIN_USER_ACTIVITY_USE_CASE');

export interface IGetAdminUserActivityUseCase {
  execute(userId: string, limit?: number): Promise<AdminUserActivitySnapshotDto>;
}
