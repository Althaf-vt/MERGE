import { PRORATION_POLICY } from '../../domain/constants/billing.constants';
import { SubscriptionPlan } from '../../domain/entities/subscription-plan.entity';
import { ProrationCalculationResult } from '../../domain/interfaces/proration.types';
import { UpgradePreviewPlanSummaryDto, UpgradePreviewResponseDto } from '../dtos/upgrade-preview.dto';

export class UpgradePreviewDtoMapper {
  public static toPlanSummary(plan: SubscriptionPlan): UpgradePreviewPlanSummaryDto {
    return {
      id: plan.id,
      name: plan.name,
      code: plan.code,
      billingPeriod: plan.billingPeriod,
    };
  }

  public static toIneligibleResponse(params: {
    reason: string;
    currentPlan: SubscriptionPlan | null;
    targetPlan: SubscriptionPlan;
    atDate: Date;
  }): UpgradePreviewResponseDto {
    const targetPrice = params.targetPlan.calculateEffectivePrice(params.atDate);
    return {
      isEligible: false,
      ineligibleReason: params.reason,
      currentPlan: params.currentPlan ? this.toPlanSummary(params.currentPlan) : null,
      targetPlan: this.toPlanSummary(params.targetPlan),
      currency: targetPrice.currency,
      currentEffectiveValue: 0,
      unusedCreditAmount: 0,
      targetPlanPrice: targetPrice.amount,
      payableAmount: targetPrice.amount,
      remainingDaysApprox: 0,
      newPeriodStart: params.atDate,
      newPeriodEnd: params.targetPlan.billingPeriodVO.calculatePeriodEnd(params.atDate),
    };
  }

  public static toEligibleResponse(params: {
    currentPlan: SubscriptionPlan;
    targetPlan: SubscriptionPlan;
    proration: ProrationCalculationResult;
  }): UpgradePreviewResponseDto {
    const { currentPlan, targetPlan, proration } = params;
    return {
      isEligible: true,
      ineligibleReason: null,
      currentPlan: this.toPlanSummary(currentPlan),
      targetPlan: this.toPlanSummary(targetPlan),
      currency: proration.upgradeAmount.currency,
      currentEffectiveValue: proration.currentEffectiveValue.amount,
      unusedCreditAmount: proration.unusedValue.amount,
      targetPlanPrice: proration.targetPlanPrice.amount,
      payableAmount: proration.upgradeAmount.amount,
      remainingDaysApprox: Math.max(1, Math.ceil(proration.remainingDurationMs / PRORATION_POLICY.MS_PER_DAY)),
      newPeriodStart: proration.newPeriodStart,
      newPeriodEnd: proration.newPeriodEnd,
    };
  }
}
