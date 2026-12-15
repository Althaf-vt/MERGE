import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { LumenRecommendationStatus } from '../../domain/enums/lumen.enums';
import { LUMEN_DTO_VALIDATION, LUMEN_PAGINATION_DEFAULTS } from '../constants/lumen-application.constants';

export class ToggleUserLumenDto {
  @IsBoolean()
  public enabled!: boolean;
}

export class GetUserLumenFeedQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(LUMEN_PAGINATION_DEFAULTS.DEFAULT_PAGE)
  public page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(LUMEN_PAGINATION_DEFAULTS.MIN_LIMIT)
  @Max(LUMEN_PAGINATION_DEFAULTS.MAX_LIMIT)
  public limit?: number;

  @IsOptional()
  @IsEnum(LumenRecommendationStatus)
  public status?: LumenRecommendationStatus;
}

export class ApproveLumenRecommendationDto {
  @IsOptional()
  @IsString()
  @MaxLength(LUMEN_DTO_VALIDATION.MAX_EDITED_MESSAGE_LENGTH)
  public editedMessage?: string;
}
