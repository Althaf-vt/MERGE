import { Inject, Injectable } from '@nestjs/common';
import { BILLING_POLICY, PRORATION_POLICY } from '../../domain/constants/billing.constants';
import {
  BILLING_TRANSACTION_REPOSITORY,
  IBillingTransactionRepository,
} from '../../domain/interfaces/billing-transaction-repository.interface';
import {
  IUserSubscriptionRepository,
  USER_SUBSCRIPTION_REPOSITORY,
} from '../../domain/interfaces/user-subscription-repository.interface';
import { IGetBillingDashboardMetricsUseCase } from '../interfaces/billing-dashboard-metrics.use-case.interface';
import { FacadeBillingDashboardMetricsDto } from '../interfaces/billing-facades.interface';
import { BillingDashboardMetricsDtoMapper } from '../mappers/billing-dashboard-metrics-dto.mapper';

@Injectable()
export class GetBillingDashboardMetricsUseCase implements IGetBillingDashboardMetricsUseCase {
  constructor(
    @Inject(BILLING_TRANSACTION_REPOSITORY)
    private readonly _billingTransactionRepository: IBillingTransactionRepository,
    @Inject(USER_SUBSCRIPTION_REPOSITORY)
    private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
  ) {}

  async execute(): Promise<FacadeBillingDashboardMetricsDto> {
    const windowMs = BILLING_POLICY.REVENUE_METRICS_WINDOW_DAYS * PRORATION_POLICY.MS_PER_DAY;
    const sinceDate = new Date(Date.now() - windowMs);

    const [transactionMetrics, activeSubscriptions] = await Promise.all([
      this._billingTransactionRepository.getRevenueMetrics(sinceDate),
      this._userSubscriptionRepository.countActiveSubscriptions(),
    ]);

    return BillingDashboardMetricsDtoMapper.toFacadeDto(transactionMetrics, activeSubscriptions);
  }
}
