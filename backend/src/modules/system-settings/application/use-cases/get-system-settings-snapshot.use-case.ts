import { Inject, Injectable } from '@nestjs/common';
import {
  ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
} from '../../domain/interfaces/system-settings-repository.interface';
import { SystemSettingsSnapshot } from '../../domain/interfaces/system-settings.types';
import {
  ISystemSettingsCacheService,
  SYSTEM_SETTINGS_CACHE_SERVICE,
} from '../interfaces/system-settings-cache.interface';
import { IGetSystemSettingsSnapshotUseCase } from '../interfaces/system-settings.use-cases.interface';

@Injectable()
export class GetSystemSettingsSnapshotUseCase implements IGetSystemSettingsSnapshotUseCase {
  constructor(
    @Inject(SYSTEM_SETTINGS_REPOSITORY)
    private readonly _repository: ISystemSettingsRepository,
    @Inject(SYSTEM_SETTINGS_CACHE_SERVICE)
    private readonly _cache: ISystemSettingsCacheService,
  ) {}

  async execute(): Promise<SystemSettingsSnapshot> {
    const cached = await this._cache.getSnapshot();
    if (cached) {
      return cached;
    }

    const aggregate = await this._repository.findOrCreateDefault();
    const snapshot = aggregate.toSnapshot();
    await this._cache.setSnapshot(snapshot);
    return snapshot;
  }
}
