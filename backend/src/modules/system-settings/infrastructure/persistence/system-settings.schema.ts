import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import {
  DEFAULT_SYSTEM_SETTINGS,
  SYSTEM_SETTINGS_DEFAULT_REVISION,
  SYSTEM_SETTINGS_DEFAULT_VERSION,
  SYSTEM_SETTINGS_KEY,
} from '../../domain/constants/system-settings.constants';
import {
  AiFeaturesSettingsProps,
  AuthSettingsProps,
  GeneralSettingsProps,
  ModerationSettingsProps,
  MonetizationSettingsProps,
  NotificationSettingsProps,
  SupportSettingsProps,
} from '../../domain/interfaces/system-settings.types';

export type SystemSettingsDocument = SystemSettingsSchemaClass & Document;

export interface SystemSettingsPersistenceRecord {
  _id: unknown;
  settingsKey: string;
  revision?: number;
  version: number | string;
  general?: Partial<GeneralSettingsProps>;
  authentication?: Partial<AuthSettingsProps>;
  monetization?: Partial<MonetizationSettingsProps>;
  aiFeatures?: Partial<AiFeaturesSettingsProps>;
  moderation?: Partial<ModerationSettingsProps>;
  support?: Partial<SupportSettingsProps>;
  notifications?: Partial<NotificationSettingsProps>;
  lastUpdatedByAdminId?: string | null;
  lastUpdatedSection?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

@Schema({ timestamps: true, collection: 'system_settings' })
export class SystemSettingsSchemaClass {
  @Prop({
    type: String,
    required: true,
    unique: true,
    default: SYSTEM_SETTINGS_KEY,
  })
  settingsKey: string;

  @Prop({ type: Number, required: true, default: SYSTEM_SETTINGS_DEFAULT_REVISION })
  revision: number;

  @Prop({ type: String, required: true, default: SYSTEM_SETTINGS_DEFAULT_VERSION })
  version: string;

  @Prop({
    type: Object,
    required: true,
    default: () => ({ ...DEFAULT_SYSTEM_SETTINGS.general }),
  })
  general: GeneralSettingsProps;

  @Prop({
    type: Object,
    required: true,
    default: () => ({ ...DEFAULT_SYSTEM_SETTINGS.authentication }),
  })
  authentication: AuthSettingsProps;

  @Prop({
    type: Object,
    required: true,
    default: () => ({ ...DEFAULT_SYSTEM_SETTINGS.monetization }),
  })
  monetization: MonetizationSettingsProps;

  @Prop({
    type: Object,
    required: true,
    default: () => ({ ...DEFAULT_SYSTEM_SETTINGS.aiFeatures }),
  })
  aiFeatures: AiFeaturesSettingsProps;

  @Prop({
    type: Object,
    required: true,
    default: () => ({ ...DEFAULT_SYSTEM_SETTINGS.moderation }),
  })
  moderation: ModerationSettingsProps;

  @Prop({
    type: Object,
    required: true,
    default: () => ({
      ...DEFAULT_SYSTEM_SETTINGS.support,
      supportSlaDefaults: {
        P0: { ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P0 },
        P1: { ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P1 },
        P2: { ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P2 },
        P3: { ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P3 },
      },
    }),
  })
  support: SupportSettingsProps;

  @Prop({
    type: Object,
    required: true,
    default: () => ({
      ...DEFAULT_SYSTEM_SETTINGS.notifications,
      templates: {
        lumenMatchAlert: {
          ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.lumenMatchAlert,
        },
        subscriptionExpiry: {
          ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.subscriptionExpiry,
        },
        inactivityReminder: {
          ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.inactivityReminder,
        },
        maintenanceNotice: {
          ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.maintenanceNotice,
        },
      },
    }),
  })
  notifications: NotificationSettingsProps;

  @Prop({ type: String, default: null })
  lastUpdatedByAdminId?: string | null;

  @Prop({ type: String, default: null })
  lastUpdatedSection?: string | null;

  createdAt: Date;
  updatedAt: Date;
}

export const SystemSettingsSchema = SchemaFactory.createForClass(SystemSettingsSchemaClass);
