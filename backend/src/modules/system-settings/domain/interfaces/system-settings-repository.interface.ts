import { SystemSettingsAggregate } from '../entities/system-settings.entity';
import { SettingsSection } from '../enums/system-settings.enums';
import {
  AiFeaturesSettingsProps,
  AuthSettingsProps,
  GeneralSettingsProps,
  ModerationSettingsProps,
  MonetizationSettingsProps,
  NotificationSettingsProps,
  SupportSettingsProps,
} from './system-settings.types';

export const SYSTEM_SETTINGS_REPOSITORY = 'SYSTEM_SETTINGS_REPOSITORY';

export type SystemSettingsSectionUpdatePayload =
  | { section: SettingsSection.GENERAL; data: GeneralSettingsProps }
  | { section: SettingsSection.AUTHENTICATION; data: AuthSettingsProps }
  | { section: SettingsSection.MONETIZATION; data: MonetizationSettingsProps }
  | { section: SettingsSection.AI_FEATURES; data: AiFeaturesSettingsProps }
  | { section: SettingsSection.MODERATION; data: ModerationSettingsProps }
  | { section: SettingsSection.SUPPORT; data: SupportSettingsProps }
  | { section: SettingsSection.NOTIFICATIONS; data: NotificationSettingsProps };

export interface ISystemSettingsRepository {
  findOrCreateDefault(): Promise<SystemSettingsAggregate>;
  updateSectionWithRevisionCheck(
    expectedRevision: number,
    nextVersion: string,
    payload: SystemSettingsSectionUpdatePayload,
    updatedByAdminId: string,
  ): Promise<SystemSettingsAggregate>;
}
