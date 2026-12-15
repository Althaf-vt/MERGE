import { IBaseRepository } from '../../../../shared/domain/interfaces/base-repository.interface';
import { BillingTransaction } from '../entities/billing-transaction.entity';
import { BillingTransactionType, TransactionStatus } from '../enums/billing.enums';

export const BILLING_TRANSACTION_REPOSITORY = 'BILLING_TRANSACTION_REPOSITORY';

export interface BillingHistoryFilter {
  userId?: string;
  type?: BillingTransactionType;
  status?: TransactionStatus;
  fromDate?: Date;
  toDate?: Date;
  page?: number;
  limit?: number;
}

export interface PaginatedBillingTransactionsResult {
  items: BillingTransaction[];
  total: number;
}

export interface BillingDateRangeFilter {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface BillingRevenueTrendPoint {
  readonly date: string;
  readonly subscriptionRevenue: number;
  readonly creditPackRevenue: number;
  readonly totalRevenue: number;
}

export interface BillingTransactionMetricsSnapshot {
  readonly currency: string;
  readonly totalRevenue: number;
  readonly subscriptionRevenue: number;
  readonly creditPackRevenue: number;
  readonly totalTransactions: number;
  readonly successfulTransactions: number;
  readonly recentRevenue30d: number;
  readonly recentRevenueInRange: number;
}

export interface IBillingTransactionRepository extends IBaseRepository<BillingTransaction> {
  findByGatewayOrderId(orderId: string): Promise<BillingTransaction | null>;
  findByGatewayPaymentId(paymentId: string): Promise<BillingTransaction | null>;
  findByReceiptNumber(receiptNumber: string): Promise<BillingTransaction | null>;
  findByUserId(
    userId: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<PaginatedBillingTransactionsResult>;
  findLatestCompletedSubscriptionTransaction(userId: string, planId: string): Promise<BillingTransaction | null>;
  findAll(filter: BillingHistoryFilter): Promise<PaginatedBillingTransactionsResult>;
  getRevenueMetrics(range: BillingDateRangeFilter): Promise<BillingTransactionMetricsSnapshot>;
  getDailyRevenueTrend(range: BillingDateRangeFilter): Promise<readonly BillingRevenueTrendPoint[]>;
  findRecentTransactions(limit: number): Promise<readonly BillingTransaction[]>;
}
