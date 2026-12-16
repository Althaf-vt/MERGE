import { Inject, Injectable } from '@nestjs/common';
import { SettingsSection } from '../../domain/enums/system-settings.enums';
import {
  ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
} from '../../domain/interfaces/system-settings-repository.interface';
import { BaseVersionedSettingsDto } from '../dtos/system-settings-base.dto';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { UpdateAiFeaturesSettingsDto } from '../dtos/update-ai-moderation-settings.dto';
import {
  ISystemSettingsCacheService,
  SYSTEM_SETTINGS_CACHE_SERVICE,
} from '../interfaces/system-settings-cache.interface';
import { IUpdateAiFeaturesSettingsUseCase } from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';
import { BaseUpdateSettingsSectionUseCase } from './base-update-settings-section.use-case';

@Injectable()
export class UpdateAiFeaturesSettingsUseCase
  extends BaseUpdateSettingsSectionUseCase
  implements IUpdateAiFeaturesSettingsUseCase
{
  constructor(
    @Inject(SYSTEM_SETTINGS_REPOSITORY) repository: ISystemSettingsRepository,
    @Inject(SYSTEM_SETTINGS_CACHE_SERVICE) cache: ISystemSettingsCacheService,
  ) {
    super(repository, cache);
  }

  execute(dto: UpdateAiFeaturesSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._executeSectionUpdate(BaseVersionedSettingsDto.resolveExpectedRevision(dto), adminId, (aggregate) => {
      aggregate.updateAiFeatures(SystemSettingsDtoMapper.toAiFeaturesProps(dto), adminId);
      return {
        section: SettingsSection.AI_FEATURES,
        data: aggregate.aiFeatures,
      };
    });
  }
}
