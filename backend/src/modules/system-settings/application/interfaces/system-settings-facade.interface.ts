import { PublicSettingsResponseDto } from '../dtos/system-settings-response.dto';
import {
  AiFeaturesSettingsProps,
  AuthSettingsProps,
  GeneralSettingsProps,
  ModerationSettingsProps,
  MonetizationSettingsProps,
  NotificationSettingsProps,
  SupportSettingsProps,
  SystemSettingsSnapshot,
} from '../../domain/interfaces/system-settings.types';

export const SYSTEM_SETTINGS_FACADE = 'SYSTEM_SETTINGS_FACADE';

export interface ISystemSettingsFacade {
  getSnapshot(): Promise<SystemSettingsSnapshot>;
  getPublicSettings(): Promise<PublicSettingsResponseDto>;
  isMaintenanceModeActive(): Promise<boolean>;
  getGeneralPolicy(): Promise<GeneralSettingsProps>;
  getAuthPolicy(): Promise<AuthSettingsProps>;
  getMonetizationPolicy(): Promise<MonetizationSettingsProps>;
  getAiFeaturesPolicy(): Promise<AiFeaturesSettingsProps>;
  getModerationPolicy(): Promise<ModerationSettingsProps>;
  getSupportPolicy(): Promise<SupportSettingsProps>;
  getNotificationPolicy(): Promise<NotificationSettingsProps>;
}
