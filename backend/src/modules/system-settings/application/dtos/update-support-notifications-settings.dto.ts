import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { SYSTEM_SETTINGS_BOUNDS } from '../../domain/constants/system-settings.constants';
import { BaseVersionedSettingsDto } from './system-settings-base.dto';

export class SlaPriorityWindowDto {
  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.SLA_MINUTES_MIN)
  firstResponseMinutes!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.SLA_MINUTES_MIN)
  resolutionMinutes!: number;
}

export class SupportSlaDefaultsDto {
  @ValidateNested()
  @Type(() => SlaPriorityWindowDto)
  P0!: SlaPriorityWindowDto;

  @ValidateNested()
  @Type(() => SlaPriorityWindowDto)
  P1!: SlaPriorityWindowDto;

  @ValidateNested()
  @Type(() => SlaPriorityWindowDto)
  P2!: SlaPriorityWindowDto;

  @ValidateNested()
  @Type(() => SlaPriorityWindowDto)
  P3!: SlaPriorityWindowDto;
}

export class UpdateSupportSettingsDto extends BaseVersionedSettingsDto {
  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MAX)
  supportMaxActiveTicketsPerAdmin!: number;

  @ValidateNested()
  @Type(() => SupportSlaDefaultsDto)
  supportSlaDefaults!: SupportSlaDefaultsDto;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MAX)
  supportWaitingForUserAutoResolveDays!: number;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MAX)
  supportResolvedAutoCloseDays!: number;
}

export class NotificationTemplateCopyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH)
  subject!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH)
  body!: string;
}

export class NotificationTemplatesMapDto {
  @ValidateNested()
  @Type(() => NotificationTemplateCopyDto)
  lumenMatchAlert!: NotificationTemplateCopyDto;

  @ValidateNested()
  @Type(() => NotificationTemplateCopyDto)
  subscriptionExpiry!: NotificationTemplateCopyDto;

  @ValidateNested()
  @Type(() => NotificationTemplateCopyDto)
  inactivityReminder!: NotificationTemplateCopyDto;

  @ValidateNested()
  @Type(() => NotificationTemplateCopyDto)
  maintenanceNotice!: NotificationTemplateCopyDto;
}

export class UpdateNotificationSettingsDto extends BaseVersionedSettingsDto {
  @IsBoolean()
  pushNotificationsEnabled!: boolean;

  @IsBoolean()
  emailNotificationsEnabled!: boolean;

  @IsBoolean()
  recommendationRemindersEnabled!: boolean;

  @IsBoolean()
  subscriptionExpiryWarningsEnabled!: boolean;

  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MIN)
  @Max(SYSTEM_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MAX)
  inactiveUserPromptDays!: number;

  @ValidateNested()
  @Type(() => NotificationTemplatesMapDto)
  templates!: NotificationTemplatesMapDto;
}
