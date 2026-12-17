import { BILLING_POLICY } from '../../domain/constants/billing.constants';
import { CreditAccount } from '../../domain/entities/credit-account.entity';
import { UserSubscription } from '../../domain/entities/user-subscription.entity';
import { PaginatedBillingTransactionsResult } from '../../domain/interfaces/billing-transaction-repository.interface';
import { BillingUserActivityDto } from '../dtos/billing-user-activity.dto';
import { BillingTransactionDtoMapper } from './billing-transaction-dto.mapper';
import { SubscriptionDtoMapper } from './subscription-dto.mapper';

export class BillingUserActivityFacadeMapper {
  public static toDto(
    subscription: UserSubscription | null,
    creditAccount: CreditAccount | null,
    transactionResult: PaginatedBillingTransactionsResult,
  ): BillingUserActivityDto {
    return {
      subscription: subscription ? SubscriptionDtoMapper.toResponseDto(subscription) : null,
      creditBalance: creditAccount ? creditAccount.balance : BILLING_POLICY.ZERO_AMOUNT,
      transactions: BillingTransactionDtoMapper.toDtoList(transactionResult.items),
      totalTransactions: transactionResult.total,
    };
  }
}
