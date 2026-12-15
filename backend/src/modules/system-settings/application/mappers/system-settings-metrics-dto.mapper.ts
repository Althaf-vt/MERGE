import { SystemSettingsSnapshot } from '../../domain/interfaces/system-settings.types';
import { FacadeSystemSettingsPlatformStatusDto } from '../interfaces/system-settings-metrics-facade.interface';

export class SystemSettingsMetricsDtoMapper {
  public static toPlatformStatusDto(snapshot: SystemSettingsSnapshot): FacadeSystemSettingsPlatformStatusDto {
    return {
      maintenanceMode: snapshot.general.maintenanceMode,
      allowRegistrations: snapshot.authentication.allowRegistrations,
      subscriptionsEnabled: snapshot.monetization.subscriptionsEnabled,
      priorityCreditsEnabled: snapshot.monetization.priorityCreditsEnabled,
      lumenEnabled: snapshot.aiFeatures.lumenEnabled,
      scenePartnerEnabled: snapshot.aiFeatures.scenePartnerEnabled,
    };
  }
}
