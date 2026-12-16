import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  CORE_NOTIFICATION_TEMPLATE_KEYS,
  NOTIFICATION_TEMPLATE_KEY_REGEX,
  SYSTEM_SETTINGS_BOUNDS,
} from '../../domain/constants/system-settings.constants';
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

export class NotificationTemplateEntryDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  id?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_KEY_MAX_LENGTH)
  @Matches(NOTIFICATION_TEMPLATE_KEY_REGEX)
  key!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_NAME_MAX_LENGTH)
  name!: string;

  @IsString()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_DESC_MAX_LENGTH)
  description!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH)
  subject!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH)
  body!: string;

  @IsBoolean()
  isEnabled!: boolean;

  @IsOptional()
  @IsBoolean()
  isCore?: boolean;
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

  @IsArray()
  @ArrayMinSize(CORE_NOTIFICATION_TEMPLATE_KEYS.length)
  @ValidateNested({ each: true })
  @Type(() => NotificationTemplateEntryDto)
  templates!: NotificationTemplateEntryDto[];
}
