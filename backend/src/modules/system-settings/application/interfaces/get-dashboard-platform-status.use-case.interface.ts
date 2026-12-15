import { FacadeSystemSettingsPlatformStatusDto } from './system-settings-metrics-facade.interface';

export const GET_DASHBOARD_PLATFORM_STATUS_USE_CASE = 'GET_DASHBOARD_PLATFORM_STATUS_USE_CASE';

export interface IGetDashboardPlatformStatusUseCase {
  execute(): Promise<FacadeSystemSettingsPlatformStatusDto>;
}
