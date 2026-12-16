import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../../domain/constants/system-settings-error-messages.constant';
import { SystemSettingsAggregate } from '../../domain/entities/system-settings.entity';
import {
  ISystemSettingsRepository,
  SystemSettingsSectionUpdatePayload,
} from '../../domain/interfaces/system-settings-repository.interface';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { ISystemSettingsCacheService } from '../interfaces/system-settings-cache.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';

export abstract class BaseUpdateSettingsSectionUseCase {
  constructor(
    protected readonly _repository: ISystemSettingsRepository,
    protected readonly _cache: ISystemSettingsCacheService,
  ) {}

  protected async _executeSectionUpdate(
    expectedVersion: number,
    adminId: string,
    applySectionUpdate: (aggregate: SystemSettingsAggregate) => SystemSettingsSectionUpdatePayload,
  ): Promise<AdminSystemSettingsResponseDto> {
    const aggregate = await this._repository.findOrCreateDefault();
    if (aggregate.revision !== expectedVersion) {
      throw new DomainException(ErrorCode.CONFLICT, SYSTEM_SETTINGS_ERROR_MESSAGES.VERSION_CONFLICT);
    }

    const nextVersion = aggregate.computeNextVersion();
    const payload = applySectionUpdate(aggregate);
    const updatedAggregate = await this._repository.updateSectionWithRevisionCheck(
      expectedVersion,
      nextVersion,
      payload,
      adminId,
    );

    const snapshot = updatedAggregate.toSnapshot();
    await this._cache.invalidate();
    await this._cache.setSnapshot(snapshot);
    return SystemSettingsDtoMapper.toAdminResponseDto(snapshot);
  }
}
