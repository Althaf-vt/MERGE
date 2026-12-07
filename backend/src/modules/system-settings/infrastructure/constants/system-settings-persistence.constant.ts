import { SettingsSection } from '../../domain/enums/system-settings.enums';

export const SYSTEM_SETTINGS_SECTION_FIELDS: Readonly<
  Record<SettingsSection, string>
> = {
  [SettingsSection.GENERAL]: 'general',
  [SettingsSection.AUTHENTICATION]: 'authentication',
  [SettingsSection.MONETIZATION]: 'monetization',
  [SettingsSection.AI_FEATURES]: 'aiFeatures',
  [SettingsSection.MODERATION]: 'moderation',
  [SettingsSection.SUPPORT]: 'support',
  [SettingsSection.NOTIFICATIONS]: 'notifications',
};

export const MONGO_DUPLICATE_KEY_ERROR_CODE = 11000;
