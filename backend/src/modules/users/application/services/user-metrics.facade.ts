import { Inject, Injectable } from '@nestjs/common';
import {
  GET_USER_DASHBOARD_METRICS_USE_CASE,
  IGetUserDashboardMetricsUseCase,
} from '../interfaces/get-user-dashboard-metrics.use-case.interface';
import {
  FacadeUserMetricsDateRangeDto,
  FacadeUserMetricsDto,
  IUserMetricsFacade,
} from '../interfaces/user-metrics-facade.interface';

@Injectable()
export class UserMetricsFacade implements IUserMetricsFacade {
  constructor(
    @Inject(GET_USER_DASHBOARD_METRICS_USE_CASE)
    private readonly _getUserDashboardMetricsUseCase: IGetUserDashboardMetricsUseCase,
  ) {}

  async getDashboardMetrics(range?: FacadeUserMetricsDateRangeDto): Promise<FacadeUserMetricsDto> {
    return this._getUserDashboardMetricsUseCase.execute(range);
  }
}
