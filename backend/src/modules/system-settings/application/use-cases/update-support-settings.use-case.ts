import { Inject, Injectable } from '@nestjs/common';
import { SettingsSection } from '../../domain/enums/system-settings.enums';
import {
  ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
} from '../../domain/interfaces/system-settings-repository.interface';
import { BaseVersionedSettingsDto } from '../dtos/system-settings-base.dto';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { UpdateSupportSettingsDto } from '../dtos/update-support-notifications-settings.dto';
import {
  ISystemSettingsCacheService,
  SYSTEM_SETTINGS_CACHE_SERVICE,
} from '../interfaces/system-settings-cache.interface';
import { IUpdateSupportSettingsUseCase } from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';
import { BaseUpdateSettingsSectionUseCase } from './base-update-settings-section.use-case';

@Injectable()
export class UpdateSupportSettingsUseCase
  extends BaseUpdateSettingsSectionUseCase
  implements IUpdateSupportSettingsUseCase
{
  constructor(
    @Inject(SYSTEM_SETTINGS_REPOSITORY) repository: ISystemSettingsRepository,
    @Inject(SYSTEM_SETTINGS_CACHE_SERVICE) cache: ISystemSettingsCacheService,
  ) {
    super(repository, cache);
  }

  execute(dto: UpdateSupportSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._executeSectionUpdate(BaseVersionedSettingsDto.resolveExpectedRevision(dto), adminId, (aggregate) => {
      aggregate.updateSupport(SystemSettingsDtoMapper.toSupportProps(dto), adminId);
      return { section: SettingsSection.SUPPORT, data: aggregate.support };
    });
  }
}
