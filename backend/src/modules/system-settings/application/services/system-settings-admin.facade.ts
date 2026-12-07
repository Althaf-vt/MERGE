import { Inject, Injectable } from '@nestjs/common';
import { SettingsSection } from '../../domain/enums/system-settings.enums';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import {
  UpdateAiFeaturesSettingsDto,
  UpdateModerationSettingsDto,
} from '../dtos/update-ai-moderation-settings.dto';
import {
  UpdateAuthSettingsDto,
  UpdateMonetizationSettingsDto,
} from '../dtos/update-auth-monetization-settings.dto';
import { UpdateGeneralSettingsDto } from '../dtos/update-general-settings.dto';
import {
  UpdateNotificationSettingsDto,
  UpdateSupportSettingsDto,
} from '../dtos/update-support-notifications-settings.dto';
import { ISystemSettingsAdminFacade } from '../interfaces/system-settings-admin-facade.interface';
import {
  GET_ADMIN_SETTINGS_USE_CASE,
  IGetAdminSettingsUseCase,
  IUpdateSystemSettingsSectionUseCase,
  UPDATE_SYSTEM_SETTINGS_SECTION_USE_CASE,
} from '../interfaces/system-settings.use-cases.interface';

@Injectable()
export class SystemSettingsAdminFacade implements ISystemSettingsAdminFacade {
  constructor(
    @Inject(GET_ADMIN_SETTINGS_USE_CASE)
    private readonly _getAdminSettingsUseCase: IGetAdminSettingsUseCase,
    @Inject(UPDATE_SYSTEM_SETTINGS_SECTION_USE_CASE)
    private readonly _updateSectionUseCase: IUpdateSystemSettingsSectionUseCase,
  ) {}

  getAdminSettings(): Promise<AdminSystemSettingsResponseDto> {
    return this._getAdminSettingsUseCase.execute();
  }

  updateGeneral(
    dto: UpdateGeneralSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSectionUseCase.execute(
      { section: SettingsSection.GENERAL, dto },
      adminId,
    );
  }

  updateAuthentication(
    dto: UpdateAuthSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSectionUseCase.execute(
      { section: SettingsSection.AUTHENTICATION, dto },
      adminId,
    );
  }

  updateMonetization(
    dto: UpdateMonetizationSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSectionUseCase.execute(
      { section: SettingsSection.MONETIZATION, dto },
      adminId,
    );
  }

  updateAiFeatures(
    dto: UpdateAiFeaturesSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSectionUseCase.execute(
      { section: SettingsSection.AI_FEATURES, dto },
      adminId,
    );
  }

  updateModeration(
    dto: UpdateModerationSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSectionUseCase.execute(
      { section: SettingsSection.MODERATION, dto },
      adminId,
    );
  }

  updateSupport(
    dto: UpdateSupportSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSectionUseCase.execute(
      { section: SettingsSection.SUPPORT, dto },
      adminId,
    );
  }

  updateNotifications(
    dto: UpdateNotificationSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSectionUseCase.execute(
      { section: SettingsSection.NOTIFICATIONS, dto },
      adminId,
    );
  }
}
