import {
  CoreNotificationTemplateMetadata,
  NotificationTemplatesMap,
  SystemSettingsSectionsProps,
} from '../interfaces/system-settings.types';

export const SYSTEM_SETTINGS_KEY = 'PLATFORM_DEFAULT';

export const SYSTEM_SETTINGS_DEFAULT_REVISION = 1;
export const SYSTEM_SETTINGS_DEFAULT_VERSION = '1.0.0';
export const SYSTEM_SETTINGS_VERSION_REGEX = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export const SYSTEM_SETTINGS_LEGACY_VERSION_MAJOR = 1;
export const SYSTEM_SETTINGS_LEGACY_VERSION_MINOR = 0;
export const NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP = '1970-01-01T00:00:00.000Z';

export const SYSTEM_SETTINGS_BOUNDS = {
  PLATFORM_NAME_MIN_LENGTH: 2,
  PLATFORM_NAME_MAX_LENGTH: 80,
  DESCRIPTION_MAX_LENGTH: 500,
  MAINTENANCE_MESSAGE_MAX_LENGTH: 500,
  SESSION_TIMEOUT_DAYS_MIN: 1,
  SESSION_TIMEOUT_DAYS_MAX: 90,
  MAX_FAILED_LOGINS_MIN: 3,
  MAX_FAILED_LOGINS_MAX: 15,
  LOCKOUT_MINUTES_MIN: 5,
  LOCKOUT_MINUTES_MAX: 1440,
  VERIFICATION_EXPIRY_HOURS_MIN: 1,
  VERIFICATION_EXPIRY_HOURS_MAX: 168,
  PRIORITY_CREDIT_COST_MIN: 1,
  LUMEN_FREE_QUOTA_MIN: 0,
  LUMEN_FREE_QUOTA_MAX: 5,
  LUMEN_PREMIUM_QUOTA_MIN: 1,
  LUMEN_PREMIUM_QUOTA_MAX: 20,
  LUMEN_EXPIRY_HOURS_MIN: 12,
  LUMEN_EXPIRY_HOURS_MAX: 168,
  LUMEN_BACKLOG_MIN: 1,
  LUMEN_BACKLOG_MAX: 20,
  SCENE_PARTNER_DURATION_MIN: 5,
  SCENE_PARTNER_DURATION_MAX: 60,
  TOXICITY_THRESHOLD_MIN: 0.5,
  TOXICITY_THRESHOLD_MAX: 0.95,
  SUPPORT_MAX_TICKETS_MIN: 1,
  SUPPORT_MAX_TICKETS_MAX: 50,
  SUPPORT_AUTO_RESOLVE_DAYS_MIN: 1,
  SUPPORT_AUTO_RESOLVE_DAYS_MAX: 30,
  SUPPORT_AUTO_CLOSE_DAYS_MIN: 1,
  SUPPORT_AUTO_CLOSE_DAYS_MAX: 30,
  SLA_MINUTES_MIN: 1,
  INACTIVE_PROMPT_DAYS_MIN: 3,
  INACTIVE_PROMPT_DAYS_MAX: 90,
  TEMPLATE_KEY_MIN_LENGTH: 1,
  TEMPLATE_KEY_MAX_LENGTH: 64,
  TEMPLATE_NAME_MIN_LENGTH: 1,
  TEMPLATE_NAME_MAX_LENGTH: 80,
  TEMPLATE_DESC_MIN_LENGTH: 0,
  TEMPLATE_DESC_MAX_LENGTH: 200,
  TEMPLATE_SUBJECT_MIN_LENGTH: 1,
  TEMPLATE_SUBJECT_MAX_LENGTH: 120,
  TEMPLATE_BODY_MIN_LENGTH: 1,
  TEMPLATE_BODY_MAX_LENGTH: 2000,
  MAX_CUSTOM_TEMPLATES: 25,
  REVISION_MIN: 1,
} as const;

export const NOTIFICATION_TEMPLATE_KEY_REGEX = /^[a-zA-Z0-9]+(?:_[a-zA-Z0-9]+)*$/;

export const CORE_NOTIFICATION_TEMPLATE_KEYS = [
  'lumenMatchAlert',
  'subscriptionExpiry',
  'inactivityReminder',
  'maintenanceNotice',
] as const;

export const CORE_NOTIFICATION_TEMPLATE_METADATA: readonly CoreNotificationTemplateMetadata[] = [
  {
    id: 'core-lumenMatchAlert',
    key: 'lumenMatchAlert',
    name: 'Lumen Match Alert',
    description: 'Sent when Lumen curates a new match recommendation.',
  },
  {
    id: 'core-subscriptionExpiry',
    key: 'subscriptionExpiry',
    name: 'Subscription Expiry Warning',
    description: 'Sent before a user subscription expires.',
  },
  {
    id: 'core-inactivityReminder',
    key: 'inactivityReminder',
    name: 'Inactivity Reminder',
    description: 'Sent to prompt inactive users to return to MERGE.',
  },
  {
    id: 'core-maintenanceNotice',
    key: 'maintenanceNotice',
    name: 'Maintenance Notice',
    description: 'Sent to notify users of scheduled platform maintenance.',
  },
] as const;

export const DEFAULT_NOTIFICATION_TEMPLATE_COPY: NotificationTemplatesMap = {
  lumenMatchAlert: {
    subject: 'You have a new Lumen match recommendation',
    body: 'Lumen found a thoughtful new match for you on MERGE. Open your inbox to review the introduction draft.',
  },
  subscriptionExpiry: {
    subject: 'Your MERGE Premium subscription is expiring soon',
    body: 'Renew your subscription to keep unlimited Lumen recommendations and Scene Partner access active.',
  },
  inactivityReminder: {
    subject: 'New people are waiting to connect on MERGE',
    body: 'Log back in to explore updated recommendations and active conversations.',
  },
  maintenanceNotice: {
    subject: 'Scheduled MERGE platform maintenance',
    body: 'MERGE will be briefly unavailable for scheduled maintenance. Thank you for your patience.',
  },
};

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsSectionsProps = {
  general: {
    platformName: 'MERGE',
    platformDescription: 'Inclusive dating and authentic connection platform built with accessibility first.',
    supportEmail: 'support@merge.app',
    logoUrl: '',
    faviconUrl: '',
    maintenanceMode: false,
    maintenanceMessage: 'MERGE is currently undergoing scheduled maintenance. Please check back shortly.',
    helpCenterUrl: 'https://merge.app/help',
    privacyPolicyUrl: 'https://merge.app/privacy',
    termsOfServiceUrl: 'https://merge.app/terms',
    contactPhone: '',
    contactAddress: '',
  },
  authentication: {
    allowRegistrations: true,
    requireEmailVerification: true,
    requireProfileCompletion: true,
    enableEmailLogin: true,
    enableGoogleLogin: true,
    sessionTimeoutDays: 7,
    maxFailedLoginAttempts: 5,
    lockoutDurationMinutes: 30,
    verificationLinkExpiryHours: 24,
  },
  monetization: {
    subscriptionsEnabled: true,
    priorityCreditsEnabled: true,
    priorityIntroCreditCost: 1,
    allowSubscriptionPurchases: true,
    allowCreditPurchases: true,
  },
  aiFeatures: {
    lumenEnabled: true,
    lumenDraftGenerationEnabled: true,
    lumenFreeDailyQuota: 1,
    lumenPremiumDailyQuota: 5,
    lumenRecommendationExpiryHours: 48,
    lumenMaxPendingBacklog: 5,
    scenePartnerEnabled: true,
    coachingModeEnabled: true,
    allowGenericSimulation: true,
    allowMatchBasedSimulation: true,
    maxSessionDurationMinutes: 20,
  },
  moderation: {
    sentinelEnabled: true,
    toxicityThreshold: 0.7,
  },
  support: {
    supportMaxActiveTicketsPerAdmin: 10,
    supportSlaDefaults: {
      P0: { firstResponseMinutes: 15, resolutionMinutes: 120 },
      P1: { firstResponseMinutes: 60, resolutionMinutes: 480 },
      P2: { firstResponseMinutes: 240, resolutionMinutes: 1440 },
      P3: { firstResponseMinutes: 1440, resolutionMinutes: 4320 },
    },
    supportWaitingForUserAutoResolveDays: 5,
    supportResolvedAutoCloseDays: 7,
  },
  notifications: {
    pushNotificationsEnabled: true,
    emailNotificationsEnabled: true,
    recommendationRemindersEnabled: true,
    subscriptionExpiryWarningsEnabled: true,
    inactiveUserPromptDays: 7,
    templates: [
      {
        ...CORE_NOTIFICATION_TEMPLATE_METADATA[0],
        ...DEFAULT_NOTIFICATION_TEMPLATE_COPY.lumenMatchAlert,
        isCore: true,
        isEnabled: true,
        createdAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
        updatedAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
      },
      {
        ...CORE_NOTIFICATION_TEMPLATE_METADATA[1],
        ...DEFAULT_NOTIFICATION_TEMPLATE_COPY.subscriptionExpiry,
        isCore: true,
        isEnabled: true,
        createdAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
        updatedAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
      },
      {
        ...CORE_NOTIFICATION_TEMPLATE_METADATA[2],
        ...DEFAULT_NOTIFICATION_TEMPLATE_COPY.inactivityReminder,
        isCore: true,
        isEnabled: true,
        createdAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
        updatedAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
      },
      {
        ...CORE_NOTIFICATION_TEMPLATE_METADATA[3],
        ...DEFAULT_NOTIFICATION_TEMPLATE_COPY.maintenanceNotice,
        isCore: true,
        isEnabled: true,
        createdAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
        updatedAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
      },
    ],
  },
};
