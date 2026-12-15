import { Inject, Injectable } from '@nestjs/common';
import {
  GET_BILLING_DASHBOARD_METRICS_USE_CASE,
  IGetBillingDashboardMetricsUseCase,
} from '../interfaces/billing-dashboard-metrics.use-case.interface';
import {
  FacadeBillingMetricsDateRangeDto,
  FacadeBillingMetricsDto,
  IBillingMetricsFacade,
} from '../interfaces/billing-metrics-facade.interface';

@Injectable()
export class BillingMetricsFacade implements IBillingMetricsFacade {
  constructor(
    @Inject(GET_BILLING_DASHBOARD_METRICS_USE_CASE)
    private readonly _getBillingDashboardMetricsUseCase: IGetBillingDashboardMetricsUseCase,
  ) {}

  async getDashboardMetrics(range?: FacadeBillingMetricsDateRangeDto): Promise<FacadeBillingMetricsDto> {
    return this._getBillingDashboardMetricsUseCase.execute(range);
  }
}
