export const AI_FEATURES_SETTINGS_FACADE = 'AI_FEATURES_SETTINGS_FACADE';

export interface AiFeaturesPolicyDto {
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

export interface IAiFeaturesSettingsFacade {
  getAiFeaturesPolicy(): Promise<AiFeaturesPolicyDto>;
}
