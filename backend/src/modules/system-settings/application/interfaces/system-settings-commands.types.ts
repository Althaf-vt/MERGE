import { SettingsSection } from '../../domain/enums/system-settings.enums';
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

export type UpdateSystemSettingsCommand =
  | { section: SettingsSection.GENERAL; dto: UpdateGeneralSettingsDto }
  | { section: SettingsSection.AUTHENTICATION; dto: UpdateAuthSettingsDto }
  | {
      section: SettingsSection.MONETIZATION;
      dto: UpdateMonetizationSettingsDto;
    }
  | { section: SettingsSection.AI_FEATURES; dto: UpdateAiFeaturesSettingsDto }
  | { section: SettingsSection.MODERATION; dto: UpdateModerationSettingsDto }
  | { section: SettingsSection.SUPPORT; dto: UpdateSupportSettingsDto }
  | {
      section: SettingsSection.NOTIFICATIONS;
      dto: UpdateNotificationSettingsDto;
    };
