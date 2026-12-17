import { BillingTransactionResponseDto } from './billing-transaction-response.dto';
import { UserSubscriptionResponseDto } from './user-subscription-response.dto';

export class BillingUserActivityDto {
  subscription: UserSubscriptionResponseDto | null;
  creditBalance: number;
  transactions: BillingTransactionResponseDto[];
  totalTransactions: number;
}
