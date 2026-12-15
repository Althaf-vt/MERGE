import { Inject, Injectable } from '@nestjs/common';
import {
  GET_DASHBOARD_PLATFORM_STATUS_USE_CASE,
  IGetDashboardPlatformStatusUseCase,
} from '../interfaces/get-dashboard-platform-status.use-case.interface';
import {
  FacadeSystemSettingsPlatformStatusDto,
  ISystemSettingsMetricsFacade,
} from '../interfaces/system-settings-metrics-facade.interface';

@Injectable()
export class SystemSettingsMetricsFacade implements ISystemSettingsMetricsFacade {
  constructor(
    @Inject(GET_DASHBOARD_PLATFORM_STATUS_USE_CASE)
    private readonly _getDashboardPlatformStatusUseCase: IGetDashboardPlatformStatusUseCase,
  ) {}

  getDashboardPlatformStatus(): Promise<FacadeSystemSettingsPlatformStatusDto> {
    return this._getDashboardPlatformStatusUseCase.execute();
  }
}
