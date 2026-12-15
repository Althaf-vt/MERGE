import { Inject, Injectable } from '@nestjs/common';
import { IGetDashboardPlatformStatusUseCase } from '../interfaces/get-dashboard-platform-status.use-case.interface';
import { FacadeSystemSettingsPlatformStatusDto } from '../interfaces/system-settings-metrics-facade.interface';
import {
  GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE,
  IGetSystemSettingsSnapshotUseCase,
} from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsMetricsDtoMapper } from '../mappers/system-settings-metrics-dto.mapper';

@Injectable()
export class GetDashboardPlatformStatusUseCase implements IGetDashboardPlatformStatusUseCase {
  constructor(
    @Inject(GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE)
    private readonly _getSystemSettingsSnapshotUseCase: IGetSystemSettingsSnapshotUseCase,
  ) {}

  async execute(): Promise<FacadeSystemSettingsPlatformStatusDto> {
    const snapshot = await this._getSystemSettingsSnapshotUseCase.execute();
    return SystemSettingsMetricsDtoMapper.toPlatformStatusDto(snapshot);
  }
}
