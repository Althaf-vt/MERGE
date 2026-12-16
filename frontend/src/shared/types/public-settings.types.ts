export interface PublicSettingsDto {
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

export interface PublicSettingsSliceState {
    maintenanceDetected: boolean;
    maintenanceRevision: number;
    maintenanceMessageOverride: string | null;
}
