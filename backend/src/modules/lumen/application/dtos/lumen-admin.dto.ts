import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { LumenActivityEventType, LumenRecommendationStatus } from '../../domain/enums/lumen.enums';
import { LumenActivityMetadata } from '../../domain/interfaces/lumen-activity-log.types';
import { LUMEN_PAGINATION_DEFAULTS } from '../constants/lumen-application.constants';
import { LumenRecommendationDto } from './lumen-user-responses.dto';

export class GetAdminLumenRecommendationsQueryDto {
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
  @IsMongoId()
  public userId?: string;

  @IsOptional()
  @IsMongoId()
  public candidateId?: string;

  @IsOptional()
  @IsEnum(LumenRecommendationStatus)
  public status?: LumenRecommendationStatus;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  public aiFallbackUsed?: boolean;
}

export class GetAdminLumenActivityQueryDto {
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
  @IsMongoId()
  public userId?: string;

  @IsOptional()
  @IsEnum(LumenActivityEventType)
  public eventType?: LumenActivityEventType;
}

export interface LumenActivityLogDto {
  readonly id: string;
  readonly userId: string;
  readonly candidateId: string | null;
  readonly eventType: LumenActivityEventType;
  readonly metadata: LumenActivityMetadata;
  readonly createdAt: Date | null;
}

export interface AdminLumenRecommendationsResponseDto {
  readonly items: LumenRecommendationDto[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
}

export interface AdminLumenActivityResponseDto {
  readonly items: LumenActivityLogDto[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
}

export interface AdminLumenEventCountDto {
  readonly eventType: LumenActivityEventType;
  readonly count: number;
}

export interface AdminLumenAnalyticsResponseDto {
  readonly totalRecommendations: number;
  readonly pendingCount: number;
  readonly approvedCount: number;
  readonly discardedCount: number;
  readonly expiredCount: number;
  readonly instantMatchCount: number;
  readonly draftEditedCount: number;
  readonly aiFallbackCount: number;
  readonly averageMatchScore: number;
  readonly approvalRate: number;
  readonly eventBreakdown: AdminLumenEventCountDto[];
}

export interface AdminTriggerLumenResponseDto {
  readonly triggered: boolean;
  readonly reason: string;
  readonly recommendationId: string | null;
}
