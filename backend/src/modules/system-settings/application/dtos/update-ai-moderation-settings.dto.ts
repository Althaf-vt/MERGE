import { IsBoolean, IsInt, IsNumber, Max, Min } from 'class-validator';
import { SYSTEM_SETTINGS_BOUNDS } from '../../domain/constants/system-settings.constants';
import { BaseVersionedSettingsDto } from './system-settings-base.dto';

export class UpdateAiFeaturesSettingsDto extends BaseVersionedSettingsDto {
  @IsBoolean()
  lumenEnabled!: boolean;

  @IsBoolean()
  lumenDraftGenerationEnabled!: boolean;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MAX)
  lumenFreeDailyQuota!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MAX)
  lumenPremiumDailyQuota!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MAX)
  lumenRecommendationExpiryHours!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.LUMEN_BACKLOG_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.LUMEN_BACKLOG_MAX)
  lumenMaxPendingBacklog!: number;

  @IsBoolean()
  scenePartnerEnabled!: boolean;

  @IsBoolean()
  coachingModeEnabled!: boolean;

  @IsBoolean()
  allowGenericSimulation!: boolean;

  @IsBoolean()
  allowMatchBasedSimulation!: boolean;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MAX)
  maxSessionDurationMinutes!: number;
}

export class UpdateModerationSettingsDto extends BaseVersionedSettingsDto {
  @IsBoolean()
  sentinelEnabled!: boolean;

  @IsNumber()
  @Min(SYSTEM_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MAX)
  toxicityThreshold!: number;
}
