import { BillingTransactionMetricsSnapshot } from '../../domain/interfaces/billing-transaction-repository.interface';
import { FacadeBillingDashboardMetricsDto } from '../interfaces/billing-facades.interface';

export class BillingDashboardMetricsDtoMapper {
  public static toFacadeDto(
    transactionMetrics: BillingTransactionMetricsSnapshot,
    activeSubscriptions: number,
  ): FacadeBillingDashboardMetricsDto {
    return {
      currency: transactionMetrics.currency,
      totalRevenue: transactionMetrics.totalRevenue,
      subscriptionRevenue: transactionMetrics.subscriptionRevenue,
      creditPackRevenue: transactionMetrics.creditPackRevenue,
      activeSubscriptions,
      totalTransactions: transactionMetrics.totalTransactions,
      successfulTransactions: transactionMetrics.successfulTransactions,
      recentRevenue30d: transactionMetrics.recentRevenue30d,
    };
  }
}
