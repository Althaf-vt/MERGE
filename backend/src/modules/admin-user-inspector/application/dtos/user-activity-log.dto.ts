import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { USER_ACTIVITY_PAGINATION_LIMITS } from '../../domain/constants/user-activity-inspector.constants';
import { UserActivityCategory, UserActivityItemType } from '../../domain/enums/user-activity.enums';

function parseOptionalQueryInt({ value }: { value: unknown }): unknown {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? Number(trimmed) : undefined;
  }
  return value;
}

export class GetUserActivityQueryDto {
  @IsOptional()
  @Transform(parseOptionalQueryInt)
  @IsInt()
  @Min(USER_ACTIVITY_PAGINATION_LIMITS.MIN_PAGE)
  @Max(USER_ACTIVITY_PAGINATION_LIMITS.MAX_PAGE)
  page?: number;

  @IsOptional()
  @Transform(parseOptionalQueryInt)
  @IsInt()
  @Min(USER_ACTIVITY_PAGINATION_LIMITS.MIN_LIMIT)
  @Max(USER_ACTIVITY_PAGINATION_LIMITS.MAX_LIMIT)
  limit?: number;

  @IsOptional()
  @IsEnum(UserActivityCategory)
  category?: UserActivityCategory;
}

export interface UserActivityBillingSummaryDto {
  planId: string | null;
  subscriptionStatus: string | null;
  currentPeriodEnd: Date | null;
  autoRenew: boolean | null;
  creditBalance: number;
}

export interface UserActivityItemDto {
  id: string;
  category: Exclude<UserActivityCategory, UserActivityCategory.ALL>;
  itemType: UserActivityItemType;
  title: string;
  summary: string;
  status: string;
  referenceCode: string | null;
  environment: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

export interface UserActivityResponseDto {
  billingSummary: UserActivityBillingSummaryDto | null;
  items: UserActivityItemDto[];
  total: number;
  page: number;
  limit: number;
}
