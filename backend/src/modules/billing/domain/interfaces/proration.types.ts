import { SubscriptionPlan } from '../entities/subscription-plan.entity';
import { UserSubscription } from '../entities/user-subscription.entity';
import { MoneyVO } from '../value-objects/money.vo';

export interface ProrationCalculationInput {
  currentSubscription: UserSubscription;
  currentPlan: SubscriptionPlan;
  targetPlan: SubscriptionPlan;
  currentEffectiveValue: MoneyVO;
  atDate?: Date;
}

export interface ProrationCalculationResult {
  totalDurationMs: number;
  remainingDurationMs: number;
  currentEffectiveValue: MoneyVO;
  unusedValue: MoneyVO;
  targetPlanPrice: MoneyVO;
  upgradeAmount: MoneyVO;
  newEffectiveValue: MoneyVO;
  newPeriodStart: Date;
  newPeriodEnd: Date;
}
