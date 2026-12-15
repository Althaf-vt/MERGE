import { BILLING_POLICY } from '../../domain/constants/billing.constants';
import { BillingTransaction } from '../../domain/entities/billing-transaction.entity';
import {
  BillingDateRangeFilter,
  BillingRevenueTrendPoint,
  BillingTransactionMetricsSnapshot,
} from '../../domain/interfaces/billing-transaction-repository.interface';
import {
  FacadeBillingMetricsDto,
  FacadeBillingRecentTransactionDto,
  FacadeBillingRevenueTrendPointDto,
} from '../interfaces/billing-metrics-facade.interface';

export class BillingDashboardMetricsDtoMapper {
  public static toRevenueTrendDtoList(
    points: readonly BillingRevenueTrendPoint[],
    range: BillingDateRangeFilter,
  ): readonly FacadeBillingRevenueTrendPointDto[] {
    const byDate = new Map<string, BillingRevenueTrendPoint>();
    for (const point of points) {
      byDate.set(point.date, point);
    }

    const result: FacadeBillingRevenueTrendPointDto[] = [];
    const cursor = new Date(
      Date.UTC(range.startDate.getUTCFullYear(), range.startDate.getUTCMonth(), range.startDate.getUTCDate()),
    );
    const endCursor = new Date(
      Date.UTC(range.endDate.getUTCFullYear(), range.endDate.getUTCMonth(), range.endDate.getUTCDate()),
    );

    while (cursor.getTime() <= endCursor.getTime()) {
      const dateKey = cursor.toISOString().slice(0, BILLING_POLICY.ISO_DATE_PREFIX_LENGTH);
      const matched = byDate.get(dateKey);
      result.push({
        date: dateKey,
        subscriptionRevenue: matched?.subscriptionRevenue ?? BILLING_POLICY.ZERO_AMOUNT,
        creditPackRevenue: matched?.creditPackRevenue ?? BILLING_POLICY.ZERO_AMOUNT,
        totalRevenue: matched?.totalRevenue ?? BILLING_POLICY.ZERO_AMOUNT,
      });
      cursor.setUTCDate(cursor.getUTCDate() + BILLING_POLICY.DAY_INCREMENT_STEP);
    }

    return result;
  }

  public static toRecentTransactionDto(transaction: BillingTransaction): FacadeBillingRecentTransactionDto {
    return {
      id: transaction.id,
      userId: transaction.userId,
      type: transaction.type,
      status: transaction.status,
      amount: transaction.amount?.amount ?? BILLING_POLICY.ZERO_AMOUNT,
      currency: transaction.amount?.currency ?? BILLING_POLICY.DEFAULT_CURRENCY,
      description: transaction.description,
      createdAt: transaction.createdAt,
    };
  }

  public static toRecentTransactionDtoList(
    transactions: readonly BillingTransaction[],
  ): readonly FacadeBillingRecentTransactionDto[] {
    return transactions.map((transaction) => this.toRecentTransactionDto(transaction));
  }

  public static toFacadeDto(
    transactionMetrics: BillingTransactionMetricsSnapshot,
    activeSubscriptions: number,
    revenueTrend: readonly BillingRevenueTrendPoint[],
    recentTransactions: readonly BillingTransaction[],
    range: BillingDateRangeFilter,
  ): FacadeBillingMetricsDto {
    return {
      currency: transactionMetrics.currency,
      totalRevenue: transactionMetrics.totalRevenue,
      subscriptionRevenue: transactionMetrics.subscriptionRevenue,
      creditPackRevenue: transactionMetrics.creditPackRevenue,
      activeSubscriptions,
      totalTransactions: transactionMetrics.totalTransactions,
      successfulTransactions: transactionMetrics.successfulTransactions,
      recentRevenue30d: transactionMetrics.recentRevenue30d,
      recentRevenueInRange: transactionMetrics.recentRevenueInRange,
      revenueTrend: this.toRevenueTrendDtoList(revenueTrend, range),
      recentTransactions: this.toRecentTransactionDtoList(recentTransactions),
    };
  }
}
