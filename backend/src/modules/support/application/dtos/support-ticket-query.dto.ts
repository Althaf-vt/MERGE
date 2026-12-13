import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { SUPPORT_PAGINATION_DEFAULTS } from '../../domain/constants/support.constants';
import { AdminSupportQueueView } from '../../domain/enums/support.enums';

abstract class SupportPaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(SUPPORT_PAGINATION_DEFAULTS.DEFAULT_PAGE)
  page = SUPPORT_PAGINATION_DEFAULTS.DEFAULT_PAGE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SUPPORT_PAGINATION_DEFAULTS.MAX_LIMIT)
  limit = SUPPORT_PAGINATION_DEFAULTS.DEFAULT_LIMIT;
}

export class SupportTicketQueryDto extends SupportPaginationQueryDto {}

export class AdminSupportTicketQueryDto extends SupportPaginationQueryDto {
  @IsOptional()
  @IsEnum(AdminSupportQueueView)
  view = AdminSupportQueueView.ALL;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  slaDueBefore?: Date;
}

export class AdminSupportOperationalMetricsQueryDto {
  @Type(() => Date)
  @IsDate()
  from!: Date;

  @Type(() => Date)
  @IsDate()
  to!: Date;
}
