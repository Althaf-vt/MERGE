import { AdminDashboardFilterQueryDto } from '../dtos/admin-dashboard-filter.dto';
import { AdminDashboardOverviewResponseDto, AdminRevenueMetricsResponseDto } from '../dtos/admin-dashboard.dto';

export const GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE = 'GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE';
export const GET_ADMIN_REVENUE_METRICS_USE_CASE = 'GET_ADMIN_REVENUE_METRICS_USE_CASE';

export interface IGetAdminDashboardOverviewUseCase {
  execute(filter?: AdminDashboardFilterQueryDto): Promise<AdminDashboardOverviewResponseDto>;
}

export interface IGetAdminRevenueMetricsUseCase {
  execute(filter?: AdminDashboardFilterQueryDto): Promise<AdminRevenueMetricsResponseDto>;
}
