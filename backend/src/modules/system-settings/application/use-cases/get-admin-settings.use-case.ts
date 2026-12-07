import { Inject, Injectable } from '@nestjs/common';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import {
  GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE,
  IGetAdminSettingsUseCase,
  IGetSystemSettingsSnapshotUseCase,
} from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';

@Injectable()
export class GetAdminSettingsUseCase implements IGetAdminSettingsUseCase {
  constructor(
    @Inject(GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE)
    private readonly _getSnapshotUseCase: IGetSystemSettingsSnapshotUseCase,
  ) {}

  async execute(): Promise<AdminSystemSettingsResponseDto> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return SystemSettingsDtoMapper.toAdminResponseDto(snapshot);
  }
}
