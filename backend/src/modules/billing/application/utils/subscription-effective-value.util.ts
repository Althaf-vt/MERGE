import { SubscriptionPlan } from '../../domain/entities/subscription-plan.entity';
import { UserSubscription } from '../../domain/entities/user-subscription.entity';
import { IBillingTransactionRepository } from '../../domain/interfaces/billing-transaction-repository.interface';
import { MoneyVO } from '../../domain/value-objects/money.vo';

export async function resolveEffectiveSubscriptionValue(
  subscription: UserSubscription,
  currentPlan: SubscriptionPlan,
  billingTransactionRepository: IBillingTransactionRepository,
): Promise<MoneyVO> {
  if (subscription.effectiveValue) {
    return subscription.effectiveValue;
  }

  const latestTx = await billingTransactionRepository.findLatestCompletedSubscriptionTransaction(
    subscription.userId,
    currentPlan.id,
  );

  return latestTx?.amount ?? currentPlan.price;
}
