import { Inject, Injectable } from '@nestjs/common';
import { PublicSettingsResponseDto } from '../dtos/system-settings-response.dto';
import {
  GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE,
  IGetPublicSettingsUseCase,
  IGetSystemSettingsSnapshotUseCase,
} from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';

@Injectable()
export class GetPublicSettingsUseCase implements IGetPublicSettingsUseCase {
  constructor(
    @Inject(GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE)
    private readonly _getSnapshotUseCase: IGetSystemSettingsSnapshotUseCase,
  ) {}

  async execute(): Promise<PublicSettingsResponseDto> {
    const snapshot = await this._getSnapshotUseCase.execute();
    return SystemSettingsDtoMapper.toPublicResponseDto(snapshot);
  }
}
