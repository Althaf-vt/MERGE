import {
  AiFeaturesSettingsProps,
  AuthSettingsProps,
  GeneralSettingsProps,
  ModerationSettingsProps,
  MonetizationSettingsProps,
  NotificationSettingsProps,
  SupportSettingsProps,
} from '../../domain/interfaces/system-settings.types';

export interface AdminSystemSettingsResponseDto {
  id: string;
  revision: number;
  version: string;
  general: GeneralSettingsProps;
  authentication: AuthSettingsProps;
  monetization: MonetizationSettingsProps;
  aiFeatures: AiFeaturesSettingsProps;
  moderation: ModerationSettingsProps;
  support: SupportSettingsProps;
  notifications: NotificationSettingsProps;
  lastUpdatedByAdminId: string | null;
  lastUpdatedSection: string | null;
  updatedAt: Date | null;
}

export interface PublicSettingsResponseDto {
  platformName: string;
  platformDescription: string;
  supportEmail: string;
  logoUrl: string;
  faviconUrl: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  helpCenterUrl: string;
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
  contactPhone: string;
  contactAddress: string;
  allowRegistrations: boolean;
  requireEmailVerification: boolean;
  requireProfileCompletion: boolean;
  enableEmailLogin: boolean;
  enableGoogleLogin: boolean;
  lumenEnabled: boolean;
  scenePartnerEnabled: boolean;
  coachingModeEnabled: boolean;
  allowGenericSimulation: boolean;
  allowMatchBasedSimulation: boolean;
  maxSessionDurationMinutes: number;
  subscriptionsEnabled: boolean;
  allowSubscriptionPurchases: boolean;
  priorityCreditsEnabled: boolean;
  allowCreditPurchases: boolean;
  priorityIntroCreditCost: number;
}
