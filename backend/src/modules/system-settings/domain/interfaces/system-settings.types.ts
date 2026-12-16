export interface GeneralSettingsProps {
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
}

export interface AuthSettingsProps {
  allowRegistrations: boolean;
  requireEmailVerification: boolean;
  requireProfileCompletion: boolean;
  enableEmailLogin: boolean;
  enableGoogleLogin: boolean;
  sessionTimeoutDays: number;
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  verificationLinkExpiryHours: number;
}

export interface MonetizationSettingsProps {
  subscriptionsEnabled: boolean;
  priorityCreditsEnabled: boolean;
  priorityIntroCreditCost: number;
  allowSubscriptionPurchases: boolean;
  allowCreditPurchases: boolean;
}

export interface AiFeaturesSettingsProps {
  lumenEnabled: boolean;
  lumenDraftGenerationEnabled: boolean;
  lumenFreeDailyQuota: number;
  lumenPremiumDailyQuota: number;
  lumenRecommendationExpiryHours: number;
  lumenMaxPendingBacklog: number;
  scenePartnerEnabled: boolean;
  coachingModeEnabled: boolean;
  allowGenericSimulation: boolean;
  allowMatchBasedSimulation: boolean;
  maxSessionDurationMinutes: number;
}

export interface ModerationSettingsProps {
  sentinelEnabled: boolean;
  toxicityThreshold: number;
}

export interface SlaPriorityWindow {
  firstResponseMinutes: number;
  resolutionMinutes: number;
}

export interface SupportSlaDefaults {
  P0: SlaPriorityWindow;
  P1: SlaPriorityWindow;
  P2: SlaPriorityWindow;
  P3: SlaPriorityWindow;
}

export interface SupportSettingsProps {
  supportMaxActiveTicketsPerAdmin: number;
  supportSlaDefaults: SupportSlaDefaults;
  supportWaitingForUserAutoResolveDays: number;
  supportResolvedAutoCloseDays: number;
}

export interface NotificationTemplateCopy {
  subject: string;
  body: string;
}

export interface NotificationTemplateEditableInput {
  key: string;
  name: string;
  description: string;
  subject: string;
  body: string;
  isEnabled: boolean;
}

export interface NotificationTemplateRecord extends NotificationTemplateEditableInput {
  id: string;
  isCore: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CoreNotificationTemplateMetadata {
  id: string;
  key: string;
  name: string;
  description: string;
}

export interface NotificationTemplateCatalogEntryInput extends NotificationTemplateEditableInput {
  id?: string;
  isCore?: boolean;
}

export interface NotificationTemplateCatalogReconcileResult {
  templates: NotificationTemplateRecord[];
  bumpType: 'patch' | 'minor';
}

export interface UpdateNotificationsInput {
  pushNotificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  recommendationRemindersEnabled: boolean;
  subscriptionExpiryWarningsEnabled: boolean;
  inactiveUserPromptDays: number;
  templates: readonly NotificationTemplateCatalogEntryInput[];
}

export interface NotificationTemplatesMap {
  lumenMatchAlert: NotificationTemplateCopy;
  subscriptionExpiry: NotificationTemplateCopy;
  inactivityReminder: NotificationTemplateCopy;
  maintenanceNotice: NotificationTemplateCopy;
}

export interface NotificationSettingsProps {
  pushNotificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  recommendationRemindersEnabled: boolean;
  subscriptionExpiryWarningsEnabled: boolean;
  inactiveUserPromptDays: number;
  templates: NotificationTemplateRecord[];
}

export interface SystemSettingsSectionsProps {
  general: GeneralSettingsProps;
  authentication: AuthSettingsProps;
  monetization: MonetizationSettingsProps;
  aiFeatures: AiFeaturesSettingsProps;
  moderation: ModerationSettingsProps;
  support: SupportSettingsProps;
  notifications: NotificationSettingsProps;
}

export interface SystemSettingsAggregateProps extends SystemSettingsSectionsProps {
  id?: string;
  settingsKey: string;
  revision: number;
  version: string;
  lastUpdatedByAdminId?: string | null;
  lastUpdatedSection?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SystemSettingsSnapshot extends SystemSettingsSectionsProps {
  id?: string;
  settingsKey: string;
  revision: number;
  version: string;
  lastUpdatedByAdminId?: string | null;
  lastUpdatedSection?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}
