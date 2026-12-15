import { IsEnum, IsISO8601, IsOptional } from 'class-validator';
import { AdminDashboardTimeframe } from '../../domain/enums/admin-dashboard-timeframe.enum';

export class AdminDashboardFilterQueryDto {
  @IsOptional()
  @IsEnum(AdminDashboardTimeframe)
  timeframe?: AdminDashboardTimeframe;

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;
}
