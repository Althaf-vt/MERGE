import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { BILLING_ERROR_MESSAGES } from '../constants/billing-error-messages.constants';
import { PRORATION_POLICY } from '../constants/billing.constants';
import { ProrationCalculationInput, ProrationCalculationResult } from '../interfaces/proration.types';
import { MoneyVO } from '../value-objects/money.vo';

export class SubscriptionProrationPolicy {
  public static calculate(input: ProrationCalculationInput): ProrationCalculationResult {
    const atDate = input.atDate ? new Date(input.atDate) : new Date();
    const { currentSubscription, currentPlan, targetPlan, currentEffectiveValue } = input;

    if (!currentSubscription.isActive(atDate)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.SUBSCRIPTION_EXPIRED_FOR_PRORATION);
    }

    if (currentPlan.id === targetPlan.id || targetPlan.billingPeriodVO.equals(currentPlan.billingPeriodVO)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.SAME_PLAN_UPGRADE_NOT_ALLOWED);
    }

    if (targetPlan.billingPeriodVO.isSameOrLowerThan(currentPlan.billingPeriodVO)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.DOWNGRADE_NOT_ALLOWED);
    }

    const targetPlanPrice = targetPlan.calculateEffectivePrice(atDate);
    if (currentEffectiveValue.currency !== targetPlanPrice.currency) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_CURRENCY_MISMATCH);
    }

    const totalDurationMs =
      currentSubscription.currentPeriodEnd.getTime() - currentSubscription.currentPeriodStart.getTime();
    if (totalDurationMs <= 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.INVALID_PERIOD_DATES);
    }

    const remainingDurationMs = Math.max(0, currentSubscription.currentPeriodEnd.getTime() - atDate.getTime());
    if (remainingDurationMs === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.SUBSCRIPTION_EXPIRED_FOR_PRORATION);
    }

    const unusedRatio = remainingDurationMs / totalDurationMs;
    const rawUnusedAmount = currentEffectiveValue.amount * unusedRatio;
    const factor = PRORATION_POLICY.CURRENCY_PRECISION_FACTOR;
    const roundedUnusedAmount = Math.round(rawUnusedAmount * factor) / factor;

    const unusedValue = MoneyVO.create({
      amount: roundedUnusedAmount,
      currency: currentEffectiveValue.currency,
    });

    const rawPayableAmount = Math.max(0, targetPlanPrice.amount - unusedValue.amount);
    const roundedPayableAmount = Math.round(rawPayableAmount * factor) / factor;

    const upgradeAmount = MoneyVO.create({
      amount: roundedPayableAmount,
      currency: targetPlanPrice.currency,
    });

    const newPeriodStart = new Date(atDate);
    const newPeriodEnd = targetPlan.billingPeriodVO.calculatePeriodEnd(newPeriodStart);

    return {
      totalDurationMs,
      remainingDurationMs,
      currentEffectiveValue,
      unusedValue,
      targetPlanPrice,
      upgradeAmount,
      newEffectiveValue: targetPlanPrice,
      newPeriodStart,
      newPeriodEnd,
    };
  }
}
