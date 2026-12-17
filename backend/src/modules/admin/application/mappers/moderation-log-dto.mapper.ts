import { ModerationLog } from '../../domain/entities/moderation-log.entity';
import { AdminUserActivityModerationDto } from '../interfaces/admin-user-activity-facade.interface';

export class ModerationLogDtoMapper {
  public static toUserActivityDto(log: ModerationLog): AdminUserActivityModerationDto {
    return {
      id: log.id ?? '',
      adminId: log.adminId,
      action: log.action,
      reason: log.reason,
      durationContext: log.durationContext ?? null,
      createdAt: log.createdAt ?? new Date(),
    };
  }

  public static toUserActivityDtoList(logs: ModerationLog[]): AdminUserActivityModerationDto[] {
    return logs.map((log) => ModerationLogDtoMapper.toUserActivityDto(log));
  }
}
