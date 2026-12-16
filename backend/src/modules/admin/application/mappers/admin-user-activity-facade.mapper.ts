import {
  AdminUserActivityAuditDto,
  AdminUserActivityKycTaskDto,
  AdminUserActivityModerationDto,
  AdminUserActivityPhotoTaskDto,
  AdminUserActivitySnapshotDto,
} from '../interfaces/admin-user-activity-facade.interface';

export class AdminUserActivityFacadeMapper {
  public static toSnapshotDto(
    moderationLogs: AdminUserActivityModerationDto[],
    adminAuditLogs: AdminUserActivityAuditDto[],
    kycTasks: AdminUserActivityKycTaskDto[],
    photoTasks: AdminUserActivityPhotoTaskDto[],
  ): AdminUserActivitySnapshotDto {
    return {
      moderationLogs,
      adminAuditLogs,
      kycTasks,
      photoTasks,
    };
  }
}
