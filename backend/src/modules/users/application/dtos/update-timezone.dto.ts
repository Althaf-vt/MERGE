import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { USER_POLICY } from '../../domain/constants/user.constants';

export class UpdateTimezoneDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(USER_POLICY.TIMEZONE_MAX_LENGTH)
  timezone!: string;
}
