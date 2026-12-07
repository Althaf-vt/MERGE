import { Inject, Injectable } from '@nestjs/common';
import { AdminSystemSettingsResponseDto } from '../dtos/system-settings-response.dto';
import { UpdateAiFeaturesSettingsDto, UpdateModerationSettingsDto } from '../dtos/update-ai-moderation-settings.dto';
import { UpdateAuthSettingsDto, UpdateMonetizationSettingsDto } from '../dtos/update-auth-monetization-settings.dto';
import { UpdateGeneralSettingsDto } from '../dtos/update-general-settings.dto';
import {
  UpdateNotificationSettingsDto,
  UpdateSupportSettingsDto,
} from '../dtos/update-support-notifications-settings.dto';
import { ISystemSettingsAdminFacade } from '../interfaces/system-settings-admin-facade.interface';
import {
  GET_ADMIN_SETTINGS_USE_CASE,
  IGetAdminSettingsUseCase,
  IUpdateAiFeaturesSettingsUseCase,
  IUpdateAuthSettingsUseCase,
  IUpdateGeneralSettingsUseCase,
  IUpdateModerationSettingsUseCase,
  IUpdateMonetizationSettingsUseCase,
  IUpdateNotificationSettingsUseCase,
  IUpdateSupportSettingsUseCase,
  UPDATE_AI_FEATURES_SETTINGS_USE_CASE,
  UPDATE_AUTH_SETTINGS_USE_CASE,
  UPDATE_GENERAL_SETTINGS_USE_CASE,
  UPDATE_MODERATION_SETTINGS_USE_CASE,
  UPDATE_MONETIZATION_SETTINGS_USE_CASE,
  UPDATE_NOTIFICATION_SETTINGS_USE_CASE,
  UPDATE_SUPPORT_SETTINGS_USE_CASE,
} from '../interfaces/system-settings.use-cases.interface';

@Injectable()
export class SystemSettingsAdminFacade implements ISystemSettingsAdminFacade {
  constructor(
    @Inject(GET_ADMIN_SETTINGS_USE_CASE)
    private readonly _getAdminSettingsUseCase: IGetAdminSettingsUseCase,
    @Inject(UPDATE_GENERAL_SETTINGS_USE_CASE)
    private readonly _updateGeneralUseCase: IUpdateGeneralSettingsUseCase,
    @Inject(UPDATE_AUTH_SETTINGS_USE_CASE)
    private readonly _updateAuthUseCase: IUpdateAuthSettingsUseCase,
    @Inject(UPDATE_MONETIZATION_SETTINGS_USE_CASE)
    private readonly _updateMonetizationUseCase: IUpdateMonetizationSettingsUseCase,
    @Inject(UPDATE_AI_FEATURES_SETTINGS_USE_CASE)
    private readonly _updateAiFeaturesUseCase: IUpdateAiFeaturesSettingsUseCase,
    @Inject(UPDATE_MODERATION_SETTINGS_USE_CASE)
    private readonly _updateModerationUseCase: IUpdateModerationSettingsUseCase,
    @Inject(UPDATE_SUPPORT_SETTINGS_USE_CASE)
    private readonly _updateSupportUseCase: IUpdateSupportSettingsUseCase,
    @Inject(UPDATE_NOTIFICATION_SETTINGS_USE_CASE)
    private readonly _updateNotificationUseCase: IUpdateNotificationSettingsUseCase,
  ) {}

  getAdminSettings(): Promise<AdminSystemSettingsResponseDto> {
    return this._getAdminSettingsUseCase.execute();
  }

  updateGeneral(dto: UpdateGeneralSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._updateGeneralUseCase.execute(dto, adminId);
  }

  updateAuthentication(dto: UpdateAuthSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._updateAuthUseCase.execute(dto, adminId);
  }

  updateMonetization(dto: UpdateMonetizationSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._updateMonetizationUseCase.execute(dto, adminId);
  }

  updateAiFeatures(dto: UpdateAiFeaturesSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._updateAiFeaturesUseCase.execute(dto, adminId);
  }

  updateModeration(dto: UpdateModerationSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._updateModerationUseCase.execute(dto, adminId);
  }

  updateSupport(dto: UpdateSupportSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._updateSupportUseCase.execute(dto, adminId);
  }

  updateNotifications(dto: UpdateNotificationSettingsDto, adminId: string): Promise<AdminSystemSettingsResponseDto> {
    return this._updateNotificationUseCase.execute(dto, adminId);
  }
}
