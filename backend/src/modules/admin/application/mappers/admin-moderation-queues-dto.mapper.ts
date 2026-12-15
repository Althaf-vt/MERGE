import { FacadeAdminModerationQueuesDto } from '../interfaces/admin-facade.interface';

export class AdminModerationQueuesDtoMapper {
  public static toFacadeDto(
    pendingPhotoVerifications: number,
    pendingKycEscalations: number,
  ): FacadeAdminModerationQueuesDto {
    return {
      pendingPhotoVerifications,
      pendingKycEscalations,
    };
  }
}
