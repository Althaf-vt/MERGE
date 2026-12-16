export interface GeneralSettingsDto {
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

export interface AuthSettingsDto {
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

export interface MonetizationSettingsDto {
    subscriptionsEnabled: boolean;
    priorityCreditsEnabled: boolean;
    priorityIntroCreditCost: number;
    allowSubscriptionPurchases: boolean;
    allowCreditPurchases: boolean;
}

export interface AiFeaturesSettingsDto {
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

export interface ModerationSettingsDto {
    sentinelEnabled: boolean;
    toxicityThreshold: number;
}

export type SupportSlaPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface SlaPriorityWindowDto {
    firstResponseMinutes: number;
    resolutionMinutes: number;
}

export type SupportSlaDefaultsDto = Record<SupportSlaPriority, SlaPriorityWindowDto>;

export interface SupportSettingsDto {
    supportMaxActiveTicketsPerAdmin: number;
    supportSlaDefaults: SupportSlaDefaultsDto;
    supportWaitingForUserAutoResolveDays: number;
    supportResolvedAutoCloseDays: number;
}

export interface NotificationTemplateEditableDto {
    id?: string;
    key: string;
    name: string;
    description: string;
    subject: string;
    body: string;
    isEnabled: boolean;
    isCore?: boolean;
}

export interface NotificationTemplateRecordDto {
    id: string;
    key: string;
    name: string;
    description: string;
    subject: string;
    body: string;
    isCore: boolean;
    isEnabled: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface NotificationSettingsDto {
    pushNotificationsEnabled: boolean;
    emailNotificationsEnabled: boolean;
    recommendationRemindersEnabled: boolean;
    subscriptionExpiryWarningsEnabled: boolean;
    inactiveUserPromptDays: number;
    templates: NotificationTemplateRecordDto[];
}

export interface AdminSystemSettingsResponseDto {
    id: string;
    revision: number;
    version: string;
    general: GeneralSettingsDto;
    authentication: AuthSettingsDto;
    monetization: MonetizationSettingsDto;
    aiFeatures: AiFeaturesSettingsDto;
    moderation: ModerationSettingsDto;
    support: SupportSettingsDto;
    notifications: NotificationSettingsDto;
    lastUpdatedByAdminId: string | null;
    lastUpdatedSection: string | null;
    updatedAt: string | null;
}

export interface VersionedSettingsPayload {
    expectedRevision: number;
}

export type UpdateGeneralSettingsPayload = GeneralSettingsDto & VersionedSettingsPayload;
export type UpdateAuthSettingsPayload = AuthSettingsDto & VersionedSettingsPayload;
export type UpdateMonetizationSettingsPayload = MonetizationSettingsDto & VersionedSettingsPayload;
export type UpdateAiFeaturesSettingsPayload = AiFeaturesSettingsDto & VersionedSettingsPayload;
export type UpdateModerationSettingsPayload = ModerationSettingsDto & VersionedSettingsPayload;
export type UpdateSupportSettingsPayload = SupportSettingsDto & VersionedSettingsPayload;
export interface UpdateNotificationSettingsPayload extends VersionedSettingsPayload {
    pushNotificationsEnabled: boolean;
    emailNotificationsEnabled: boolean;
    recommendationRemindersEnabled: boolean;
    subscriptionExpiryWarningsEnabled: boolean;
    inactiveUserPromptDays: number;
    templates: NotificationTemplateEditableDto[];
}

export type AdminSettingsTabId =
    'general' | 'authentication' | 'monetization' | 'aiFeatures' | 'moderation' | 'support' | 'notifications';

export interface AdminSettingsTabMeta {
    id: AdminSettingsTabId;
    label: string;
    description: string;
}
