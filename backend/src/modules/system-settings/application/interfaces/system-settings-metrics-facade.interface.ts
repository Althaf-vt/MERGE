export const SYSTEM_SETTINGS_METRICS_FACADE = 'SYSTEM_SETTINGS_METRICS_FACADE';

export interface FacadeSystemSettingsPlatformStatusDto {
  readonly maintenanceMode: boolean;
  readonly allowRegistrations: boolean;
  readonly subscriptionsEnabled: boolean;
  readonly priorityCreditsEnabled: boolean;
  readonly lumenEnabled: boolean;
  readonly scenePartnerEnabled: boolean;
}

export interface ISystemSettingsMetricsFacade {
  getDashboardPlatformStatus(): Promise<FacadeSystemSettingsPlatformStatusDto>;
}
