import { FacadeBillingDashboardMetricsDto } from './billing-facades.interface';

export const GET_BILLING_DASHBOARD_METRICS_USE_CASE = 'GET_BILLING_DASHBOARD_METRICS_USE_CASE';

export interface IGetBillingDashboardMetricsUseCase {
  execute(): Promise<FacadeBillingDashboardMetricsDto>;
}
