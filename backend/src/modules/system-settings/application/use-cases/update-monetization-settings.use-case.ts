import { Inject, Injectable } from '@nestjs/common';
import { SettingsSection } from '../../domain/enums/system-settings.enums';
import {
  ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
} from '../../domain/interfaces/system-settings-repository.interface';
import { BaseVersionedSettingsDto } from '../dtos/system-settings-base.dto';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { UpdateMonetizationSettingsDto } from '../dtos/update-auth-monetization-settings.dto';
import {
  ISystemSettingsCacheService,
  SYSTEM_SETTINGS_CACHE_SERVICE,
} from '../interfaces/system-settings-cache.interface';
import { IUpdateMonetizationSettingsUseCase } from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';
import { BaseUpdateSettingsSectionUseCase } from './base-update-settings-section.use-case';

@Injectable()
export class UpdateMonetizationSettingsUseCase
  extends BaseUpdateSettingsSectionUseCase
  implements IUpdateMonetizationSettingsUseCase
{
  constructor(
    @Inject(SYSTEM_SETTINGS_REPOSITORY) repository: ISystemSettingsRepository,
    @Inject(SYSTEM_SETTINGS_CACHE_SERVICE) cache: ISystemSettingsCacheService,
  ) {
    super(repository, cache);
  }

  execute(dto: UpdateMonetizationSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._executeSectionUpdate(BaseVersionedSettingsDto.resolveExpectedRevision(dto), adminId, (aggregate) => {
      aggregate.updateMonetization(SystemSettingsDtoMapper.toMonetizationProps(dto), adminId);
      return {
        section: SettingsSection.MONETIZATION,
        data: aggregate.monetization,
      };
    });
  }
}
