import { Inject, Injectable } from '@nestjs/common';
import { SettingsSection } from '../../domain/enums/system-settings.enums';
import {
  ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
} from '../../domain/interfaces/system-settings-repository.interface';
import { BaseVersionedSettingsDto } from '../dtos/system-settings-base.dto';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { UpdateGeneralSettingsDto } from '../dtos/update-general-settings.dto';
import {
  ISystemSettingsCacheService,
  SYSTEM_SETTINGS_CACHE_SERVICE,
} from '../interfaces/system-settings-cache.interface';
import { IUpdateGeneralSettingsUseCase } from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';
import { BaseUpdateSettingsSectionUseCase } from './base-update-settings-section.use-case';

@Injectable()
export class UpdateGeneralSettingsUseCase
  extends BaseUpdateSettingsSectionUseCase
  implements IUpdateGeneralSettingsUseCase
{
  constructor(
    @Inject(SYSTEM_SETTINGS_REPOSITORY) repository: ISystemSettingsRepository,
    @Inject(SYSTEM_SETTINGS_CACHE_SERVICE) cache: ISystemSettingsCacheService,
  ) {
    super(repository, cache);
  }

  execute(dto: UpdateGeneralSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._executeSectionUpdate(BaseVersionedSettingsDto.resolveExpectedRevision(dto), adminId, (aggregate) => {
      aggregate.updateGeneral(SystemSettingsDtoMapper.toGeneralProps(dto), adminId);
      return { section: SettingsSection.GENERAL, data: aggregate.general };
    });
  }
}
