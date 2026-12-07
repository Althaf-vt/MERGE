import { IsInt, Min } from 'class-validator';

export class BaseVersionedSettingsDto {
  @IsInt()
  @Min(1)
  expectedVersion!: number;
}
