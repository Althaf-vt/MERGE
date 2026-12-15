import { FacadeUserDashboardDateRangeDto, FacadeUserDashboardMetricsDto } from './user-management-facade.interface';

export const GET_USER_DASHBOARD_METRICS_USE_CASE = 'GET_USER_DASHBOARD_METRICS_USE_CASE';

export interface IGetUserDashboardMetricsUseCase {
  execute(range?: FacadeUserDashboardDateRangeDto): Promise<FacadeUserDashboardMetricsDto>;
}
