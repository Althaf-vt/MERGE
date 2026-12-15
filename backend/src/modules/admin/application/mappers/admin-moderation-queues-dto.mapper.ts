import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import {
  FacadeAdminModerationQueuesDto,
  FacadeDailyQueueHealthPointDto,
} from '../interfaces/admin-metrics-facade.interface';

export class AdminModerationQueuesDtoMapper {
  public static toFacadeDto(
    pendingPhotoVerifications: number,
    pendingKycEscalations: number,
    photoDaily: Record<string, number>,
    kycDaily: Record<string, number>,
    historyStartMs: number,
    endUtcStartMs: number,
  ): FacadeAdminModerationQueuesDto {
    const dailyQueueHistory30d: FacadeDailyQueueHealthPointDto[] = [];
    for (let dayMs = historyStartMs; dayMs <= endUtcStartMs; dayMs += ADMIN_POLICY.MS_PER_DAY) {
      const dateStr = new Date(dayMs).toISOString().slice(0, ADMIN_POLICY.ISO_DATE_PREFIX_LENGTH);
      dailyQueueHistory30d.push({
        date: dateStr,
        pendingCount: (photoDaily[dateStr] ?? ADMIN_POLICY.ZERO_COUNT) + (kycDaily[dateStr] ?? ADMIN_POLICY.ZERO_COUNT),
      });
    }

    return {
      pendingPhotoVerifications,
      pendingKycEscalations,
      dailyQueueHistory30d,
    };
  }
}
