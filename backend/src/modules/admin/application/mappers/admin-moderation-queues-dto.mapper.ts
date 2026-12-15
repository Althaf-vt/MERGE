import { FacadeAdminModerationQueuesDto, FacadeDailyQueueHealthPointDto } from '../interfaces/admin-facade.interface';

export class AdminModerationQueuesDtoMapper {
  public static toFacadeDto(
    pendingPhotoVerifications: number,
    pendingKycEscalations: number,
    dailyQueueHistory30d: readonly FacadeDailyQueueHealthPointDto[],
  ): FacadeAdminModerationQueuesDto {
    return {
      pendingPhotoVerifications,
      pendingKycEscalations,
      dailyQueueHistory30d,
    };
  }
}
