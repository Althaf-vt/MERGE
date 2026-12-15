import { FacadeBillingMetricsDateRangeDto, FacadeBillingMetricsDto } from './billing-metrics-facade.interface';

export const GET_BILLING_DASHBOARD_METRICS_USE_CASE = 'GET_BILLING_DASHBOARD_METRICS_USE_CASE';

export interface IGetBillingDashboardMetricsUseCase {
  execute(range?: FacadeBillingMetricsDateRangeDto): Promise<FacadeBillingMetricsDto>;
}
