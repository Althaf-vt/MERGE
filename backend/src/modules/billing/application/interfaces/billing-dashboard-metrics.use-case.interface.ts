import { FacadeBillingDashboardMetricsDto, FacadeBillingDateRangeDto } from './billing-facades.interface';

export const GET_BILLING_DASHBOARD_METRICS_USE_CASE = 'GET_BILLING_DASHBOARD_METRICS_USE_CASE';

export interface IGetBillingDashboardMetricsUseCase {
  execute(range?: FacadeBillingDateRangeDto): Promise<FacadeBillingDashboardMetricsDto>;
}
