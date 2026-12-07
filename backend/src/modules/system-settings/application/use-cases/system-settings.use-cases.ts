import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../../domain/constants/system-settings-error-messages.constant';
import { SystemSettingsAggregate } from '../../domain/entities/system-settings.entity';
import { SettingsSection } from '../../domain/enums/system-settings.enums';
import {
  ISystemSettingsRepository,
  SYSTEM_SETTINGS_REPOSITORY,
  SystemSettingsSectionUpdatePayload,
} from '../../domain/interfaces/system-settings-repository.interface';
import { SystemSettingsSnapshot } from '../../domain/interfaces/system-settings.types';
import {
  AdminSystemSettingsResponseDto,
  PublicSettingsResponseDto,
} from '../dtos/system-settings-response.dto';
import {
  ISystemSettingsCacheService,
  SYSTEM_SETTINGS_CACHE_SERVICE,
} from '../interfaces/system-settings-cache.interface';
import { UpdateSystemSettingsCommand } from '../interfaces/system-settings-commands.types';
import {
  GET_SYSTEM_SETTINGS_SNAPSHOT_USE_CASE,
  IGetAdminSettingsUseCase,
  IGetPublicSettingsUseCase,
  IGetSystemSettingsSnapshotUseCase,
  IUpdateSystemSettingsSectionUseCase,
} from '../interfaces/system-settings.use-cases.interface';
import { SystemSettingsDtoMapper } from '../mappers/system-settings-dto.mapper';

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

@Injectable()
export class UpdateSystemSettingsSectionUseCase implements IUpdateSystemSettingsSectionUseCase {
  constructor(
    @Inject(SYSTEM_SETTINGS_REPOSITORY)
    private readonly _repository: ISystemSettingsRepository,
    @Inject(SYSTEM_SETTINGS_CACHE_SERVICE)
    private readonly _cache: ISystemSettingsCacheService,
  ) {}

  async execute(
    command: UpdateSystemSettingsCommand,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    const aggregate = await this._repository.findOrCreateDefault();
    if (aggregate.version !== command.dto.expectedVersion) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        SYSTEM_SETTINGS_ERROR_MESSAGES.VERSION_CONFLICT,
      );
    }

    const payload = this._applySectionUpdate(aggregate, command, adminId);
    const updatedAggregate =
      await this._repository.updateSectionWithVersionCheck(
        command.dto.expectedVersion,
        payload,
        adminId,
      );

    const snapshot = updatedAggregate.toSnapshot();
    await this._cache.setSnapshot(snapshot);
    return SystemSettingsDtoMapper.toAdminResponseDto(snapshot);
  }

  private _applySectionUpdate(
    aggregate: SystemSettingsAggregate,
    command: UpdateSystemSettingsCommand,
    adminId: string,
  ): SystemSettingsSectionUpdatePayload {
    switch (command.section) {
      case SettingsSection.GENERAL:
        aggregate.updateGeneral(
          SystemSettingsDtoMapper.toGeneralProps(command.dto),
          adminId,
        );
        return { section: SettingsSection.GENERAL, data: aggregate.general };

      case SettingsSection.AUTHENTICATION:
        aggregate.updateAuthentication(
          SystemSettingsDtoMapper.toAuthProps(command.dto),
          adminId,
        );
        return {
          section: SettingsSection.AUTHENTICATION,
          data: aggregate.authentication,
        };

      case SettingsSection.MONETIZATION:
        aggregate.updateMonetization(
          SystemSettingsDtoMapper.toMonetizationProps(command.dto),
          adminId,
        );
        return {
          section: SettingsSection.MONETIZATION,
          data: aggregate.monetization,
        };

      case SettingsSection.AI_FEATURES:
        aggregate.updateAiFeatures(
          SystemSettingsDtoMapper.toAiFeaturesProps(command.dto),
          adminId,
        );
        return {
          section: SettingsSection.AI_FEATURES,
          data: aggregate.aiFeatures,
        };

      case SettingsSection.MODERATION:
        aggregate.updateModeration(
          SystemSettingsDtoMapper.toModerationProps(command.dto),
          adminId,
        );
        return {
          section: SettingsSection.MODERATION,
          data: aggregate.moderation,
        };

      case SettingsSection.SUPPORT:
        aggregate.updateSupport(
          SystemSettingsDtoMapper.toSupportProps(command.dto),
          adminId,
        );
        return { section: SettingsSection.SUPPORT, data: aggregate.support };

      case SettingsSection.NOTIFICATIONS:
        aggregate.updateNotifications(
          SystemSettingsDtoMapper.toNotificationProps(command.dto),
          adminId,
        );
        return {
          section: SettingsSection.NOTIFICATIONS,
          data: aggregate.notifications,
        };
    }
  }
}
