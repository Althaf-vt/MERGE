import { Inject, Injectable } from '@nestjs/common';
import { BILLING_POLICY } from '../../domain/constants/billing.constants';
import {
  BILLING_TRANSACTION_REPOSITORY,
  BillingDateRangeFilter,
  IBillingTransactionRepository,
} from '../../domain/interfaces/billing-transaction-repository.interface';
import {
  IUserSubscriptionRepository,
  USER_SUBSCRIPTION_REPOSITORY,
} from '../../domain/interfaces/user-subscription-repository.interface';
import { IGetBillingDashboardMetricsUseCase } from '../interfaces/billing-dashboard-metrics.use-case.interface';
import {
  FacadeBillingMetricsDateRangeDto,
  FacadeBillingMetricsDto,
} from '../interfaces/billing-metrics-facade.interface';
import { BillingDashboardMetricsDtoMapper } from '../mappers/billing-dashboard-metrics-dto.mapper';

@Injectable()
export class GetBillingDashboardMetricsUseCase implements IGetBillingDashboardMetricsUseCase {
  constructor(
    @Inject(BILLING_TRANSACTION_REPOSITORY)
    private readonly _billingTransactionRepository: IBillingTransactionRepository,
    @Inject(USER_SUBSCRIPTION_REPOSITORY)
    private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
  ) {}

  async execute(range?: FacadeBillingMetricsDateRangeDto): Promise<FacadeBillingMetricsDto> {
    const endDate = range ? new Date(range.endDate.getTime()) : new Date();
    const startDate = range
      ? new Date(range.startDate.getTime())
      : new Date(endDate.getTime() - BILLING_POLICY.REVENUE_METRICS_WINDOW_DAYS * BILLING_POLICY.MS_PER_DAY);

    const dateRange: BillingDateRangeFilter = { startDate, endDate };

    const [transactionMetrics, revenueTrend, recentTransactions, activeSubscriptions] = await Promise.all([
      this._billingTransactionRepository.getRevenueMetrics(dateRange),
      this._billingTransactionRepository.getDailyRevenueTrend(dateRange),
      this._billingTransactionRepository.findRecentTransactions(BILLING_POLICY.RECENT_TRANSACTIONS_DASHBOARD_LIMIT),
      this._userSubscriptionRepository.countActiveSubscriptions(),
    ]);

    return BillingDashboardMetricsDtoMapper.toFacadeDto(
      transactionMetrics,
      activeSubscriptions,
      revenueTrend,
      recentTransactions,
      dateRange,
    );
  }
}
