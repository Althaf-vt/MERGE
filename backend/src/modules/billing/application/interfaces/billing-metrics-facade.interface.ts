import { BillingTransactionType, TransactionStatus } from '../../domain/enums/billing.enums';

export const BILLING_METRICS_FACADE = 'BILLING_METRICS_FACADE';

export interface FacadeBillingMetricsDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeBillingRevenueTrendPointDto {
  readonly date: string;
  readonly subscriptionRevenue: number;
  readonly creditPackRevenue: number;
  readonly totalRevenue: number;
}

export interface FacadeBillingRecentTransactionDto {
  readonly id: string;
  readonly userId: string;
  readonly type: BillingTransactionType;
  readonly status: TransactionStatus;
  readonly amount: number;
  readonly currency: string;
  readonly description: string;
  readonly createdAt: Date;
}

export interface FacadeBillingMetricsDto {
  readonly currency: string;
  readonly totalRevenue: number;
  readonly subscriptionRevenue: number;
  readonly creditPackRevenue: number;
  readonly activeSubscriptions: number;
  readonly totalTransactions: number;
  readonly successfulTransactions: number;
  readonly recentRevenue30d: number;
  readonly recentRevenueInRange?: number;
  readonly revenueTrend?: readonly FacadeBillingRevenueTrendPointDto[];
  readonly recentTransactions?: readonly FacadeBillingRecentTransactionDto[];
}

export interface IBillingMetricsFacade {
  getDashboardMetrics(range?: FacadeBillingMetricsDateRangeDto): Promise<FacadeBillingMetricsDto>;
}
