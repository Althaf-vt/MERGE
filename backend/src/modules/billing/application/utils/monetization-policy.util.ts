import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import type { MonetizationSettingsProps } from '../../../system-settings/domain/interfaces/system-settings.types';
import { BILLING_ERROR_MESSAGES } from '../../domain/constants/billing-error-messages.constants';
import { BillingItemType } from '../../domain/enums/billing.enums';


export function assertCheckoutAllowedForItemType(
  itemType: BillingItemType,
  policy: MonetizationSettingsProps,
): void {
  if (itemType === BillingItemType.PLAN) {
    if (!policy.subscriptionsEnabled) {
      throw new DomainException(ErrorCode.FORBIDDEN, BILLING_ERROR_MESSAGES.KILL_SWITCH_SUBSCRIPTIONS_DISABLED);
    }
    if (!policy.allowSubscriptionPurchases) {
      throw new DomainException(ErrorCode.FORBIDDEN, BILLING_ERROR_MESSAGES.SUBSCRIPTION_PURCHASES_DISABLED);
    }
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
