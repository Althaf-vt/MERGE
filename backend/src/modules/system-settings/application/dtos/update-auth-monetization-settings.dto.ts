import { IsBoolean, IsInt, Max, Min } from 'class-validator';
import { SYSTEM_SETTINGS_BOUNDS } from '../../domain/constants/system-settings.constants';
import { BaseVersionedSettingsDto } from './system-settings-base.dto';

export class UpdateAuthSettingsDto extends BaseVersionedSettingsDto {
  @IsBoolean()
  allowRegistrations!: boolean;

  @IsBoolean()
  requireEmailVerification!: boolean;

  @IsBoolean()
  requireProfileCompletion!: boolean;

  @IsBoolean()
  enableEmailLogin!: boolean;

  @IsBoolean()
  enableGoogleLogin!: boolean;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MAX)
  sessionTimeoutDays!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MAX)
  maxFailedLoginAttempts!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MAX)
  lockoutDurationMinutes!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MAX)
  verificationLinkExpiryHours!: number;
}

export class UpdateMonetizationSettingsDto extends BaseVersionedSettingsDto {
  @IsBoolean()
  subscriptionsEnabled!: boolean;

  @IsBoolean()
  priorityCreditsEnabled!: boolean;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.PRIORITY_CREDIT_COST_MIN)
  priorityIntroCreditCost!: number;

  @IsBoolean()
  allowSubscriptionPurchases!: boolean;

  @IsBoolean()
  allowCreditPurchases!: boolean;
}
