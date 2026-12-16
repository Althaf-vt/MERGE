import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import type { MonetizationPolicyDto } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import { BILLING_ERROR_MESSAGES } from '../../domain/constants/billing-error-messages.constants';
import { BILLING_POLICY } from '../../domain/constants/billing.constants';
import { BillingItemType } from '../../domain/enums/billing.enums';

export function resolvePriorityIntroCreditCost(policy: MonetizationPolicyDto): number {
  const cost = policy.priorityIntroCreditCost;
  if (!Number.isFinite(cost) || cost <= BILLING_POLICY.ZERO_AMOUNT) {
    return BILLING_POLICY.PRIORITY_INTRO_CREDIT_COST;
  }
  return Math.floor(cost);
}

export function canPurchaseSubscriptions(policy: MonetizationPolicyDto): boolean {
  return policy.subscriptionsEnabled && policy.allowSubscriptionPurchases;
}

export function assertSubscriptionPurchaseAllowed(policy: MonetizationPolicyDto): void {
  if (!policy.subscriptionsEnabled) {
    throw new DomainException(ErrorCode.FORBIDDEN, BILLING_ERROR_MESSAGES.KILL_SWITCH_SUBSCRIPTIONS_DISABLED);
  }
  if (!policy.allowSubscriptionPurchases) {
    throw new DomainException(ErrorCode.FORBIDDEN, BILLING_ERROR_MESSAGES.SUBSCRIPTION_PURCHASES_DISABLED);
  }
}


export function assertCheckoutAllowedForItemType(
  itemType: BillingItemType,
  policy: MonetizationPolicyDto,
): void {
  if (itemType === BillingItemType.PLAN) {
    assertSubscriptionPurchaseAllowed(policy);
    return;
  }

  if (itemType === BillingItemType.CREDIT_PACK) {
    if (!policy.priorityCreditsEnabled) {
      throw new DomainException(ErrorCode.FORBIDDEN, BILLING_ERROR_MESSAGES.PRIORITY_CREDITS_DISABLED);
    }
    if (!policy.allowCreditPurchases) {
      throw new DomainException(ErrorCode.FORBIDDEN, BILLING_ERROR_MESSAGES.KILL_SWITCH_CREDIT_PURCHASES_DISABLED);
    }
  }
}
