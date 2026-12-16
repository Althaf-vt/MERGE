import { IsInt, Min } from 'class-validator';
import { SYSTEM_SETTINGS_BOUNDS } from '../../domain/constants/system-settings.constants';

export class BaseVersionedSettingsDto {
  @IsInt()
  @Min(SYSTEM_SETTINGS_BOUNDS.REVISION_MIN)
  expectedRevision!: number;
}
