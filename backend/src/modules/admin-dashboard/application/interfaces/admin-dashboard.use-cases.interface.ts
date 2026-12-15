import { AdminDashboardOverviewResponseDto, AdminRevenueMetricsResponseDto } from '../dtos/admin-dashboard.dto';

export const GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE = 'GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE';
export const GET_ADMIN_REVENUE_METRICS_USE_CASE = 'GET_ADMIN_REVENUE_METRICS_USE_CASE';

export interface IGetAdminDashboardOverviewUseCase {
  execute(): Promise<AdminDashboardOverviewResponseDto>;
}

export interface IGetAdminRevenueMetricsUseCase {
  execute(): Promise<AdminRevenueMetricsResponseDto>;
}
