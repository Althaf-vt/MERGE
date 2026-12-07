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

export const SYSTEM_SETTINGS_ADMIN_FACADE = 'SYSTEM_SETTINGS_ADMIN_FACADE';

export interface ISystemSettingsAdminFacade {
  getAdminSettings(): Promise<AdminSystemSettingsResponseDto>;
  updateGeneral(
    dto: UpdateGeneralSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
  updateAuthentication(
    dto: UpdateAuthSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
  updateMonetization(
    dto: UpdateMonetizationSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
  updateAiFeatures(
    dto: UpdateAiFeaturesSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
  updateModeration(
    dto: UpdateModerationSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
  updateSupport(
    dto: UpdateSupportSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
  updateNotifications(
    dto: UpdateNotificationSettingsDto,
    adminId: string,
  ): Promise<AdminSystemSettingsResponseDto>;
}
