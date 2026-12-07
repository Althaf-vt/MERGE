import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import {
  ISystemSettingsCacheService,
  SYSTEM_SETTINGS_CACHE_SERVICE,
} from '../../application/interfaces/system-settings-cache.interface';
import {
  ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
} from '../../domain/interfaces/system-settings-repository.interface';

@Injectable()
export class SystemSettingsSeederService implements OnApplicationBootstrap {
  private readonly _logger = new Logger(SystemSettingsSeederService.name);

  constructor(
    @Inject(SYSTEM_SETTINGS_REPOSITORY)
    private readonly _repository: ISystemSettingsRepository,
    @Inject(SYSTEM_SETTINGS_CACHE_SERVICE)
    private readonly _cacheService: ISystemSettingsCacheService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      const settings = await this._repository.findOrCreateDefault();
      await this._cacheService.setSnapshot(settings.toSnapshot());
      this._logger.log(
        `System settings initialized (version=${settings.version}).`,
      );
    } catch (error: unknown) {
      const { message, stack } = normalizeError(error);
      this._logger.error(
        `Failed to seed system settings on bootstrap: ${message}`,
        stack,
      );
    }
  }
}
