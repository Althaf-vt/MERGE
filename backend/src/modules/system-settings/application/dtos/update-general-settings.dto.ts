import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsOptionalHttpUrl } from '../../../../shared/application/validation/is-optional-http-url.decorator';
import { SYSTEM_SETTINGS_BOUNDS } from '../../domain/constants/system-settings.constants';
import { BaseVersionedSettingsDto } from './system-settings-base.dto';

export class UpdateGeneralSettingsDto extends BaseVersionedSettingsDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(SYSTEM_SETTINGS_BOUNDS.PLATFORM_NAME_MIN_LENGTH)
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.PLATFORM_NAME_MAX_LENGTH)
  platformName!: string;

  @IsString()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.DESCRIPTION_MAX_LENGTH)
  platformDescription!: string;

  @IsEmail()
  supportEmail!: string;

  @IsOptionalHttpUrl()
  logoUrl!: string;

  @IsOptionalHttpUrl()
  faviconUrl!: string;

  @IsBoolean()
  maintenanceMode!: boolean;

  @IsString()
  @MaxLength(SYSTEM_SETTINGS_BOUNDS.MAINTENANCE_MESSAGE_MAX_LENGTH)
  maintenanceMessage!: string;

  @IsOptionalHttpUrl()
  helpCenterUrl!: string;

  @IsOptionalHttpUrl()
  privacyPolicyUrl!: string;

  @IsOptionalHttpUrl()
  termsOfServiceUrl!: string;

  @IsString()
  contactPhone!: string;

  @IsString()
  contactAddress!: string;
}
