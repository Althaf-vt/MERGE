import { AdminDashboardTimeframe } from '../enums/admin-dashboard-timeframe.enum';

export interface DashboardDateRangeFilterInput {
  readonly timeframe?: AdminDashboardTimeframe;
  readonly from?: string;
  readonly to?: string;
}

export interface DashboardDateRangeProps {
  readonly startDate: Date;
  readonly endDate: Date;
  readonly days: number;
  readonly timeframe: string;
}
