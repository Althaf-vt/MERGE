import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { BILLING_ERROR_MESSAGES } from '../../constants/billing-error-messages.constants';
import { SubscriptionPlan } from '../../entities/subscription-plan.entity';
import { UserSubscription } from '../../entities/user-subscription.entity';
import { BillingPeriod, Currency, SubscriptionStatus } from '../../enums/billing.enums';
import { MoneyVO } from '../../value-objects/money.vo';
import { SubscriptionProrationPolicy } from '../subscription-proration.policy';

const DAY_MS = 1000 * 60 * 60 * 24;

function buildPlan(
  id: string,
  name: string,
  billingPeriod: BillingPeriod,
  amount: number,
  discountPercentage?: number,
): SubscriptionPlan {
  return SubscriptionPlan.create({
    id,
    name,
    code: `CODE_${billingPeriod}`,
    billingPeriod,
    price: { amount, currency: Currency.INR },
    entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
    offers: discountPercentage
      ? [
          {
            id: 'offer-1',
            name: 'Promo',
            discountPercentage,
            validFrom: new Date('2025-12-01T00:00:00.000Z'),
            validUntil: new Date('2027-01-01T00:00:00.000Z'),
            isActive: true,
          },
        ]
      : [],
  });
}

function buildSubscription(params: {
  id?: string;
  planId: string;
  start: Date;
  end: Date;
  effectiveValue: number;
  status?: SubscriptionStatus;
}): UserSubscription {
  return UserSubscription.create({
    id: params.id ?? 'sub-1',
    userId: 'user-1',
    planId: params.planId,
    status: params.status ?? SubscriptionStatus.ACTIVE,
    currentPeriodStart: params.start,
    currentPeriodEnd: params.end,
    entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
    effectiveValue: { amount: params.effectiveValue, currency: Currency.INR },
  });
}

describe('SubscriptionProrationPolicy', () => {
  const monthlyPlan = buildPlan('plan-m', 'Monthly Premium', BillingPeriod.MONTHLY, 499);
  const quarterlyPlan = buildPlan('plan-q', 'Quarterly Premium', BillingPeriod.QUARTERLY, 1299);
  const yearlyPlan = buildPlan('plan-y', 'Annual VIP', BillingPeriod.ANNUAL, 3899);

  it('calculates Monthly (30d) to Yearly upgrade after 2 days', () => {
    const start = new Date('2026-03-01T00:00:00.000Z');
    const end = new Date(start.getTime() + 30 * DAY_MS);
    const upgradeAt = new Date(start.getTime() + 2 * DAY_MS);
    const sub = buildSubscription({ planId: monthlyPlan.id, start, end, effectiveValue: 499 });

    const result = SubscriptionProrationPolicy.calculate({
      currentSubscription: sub,
      currentPlan: monthlyPlan,
      targetPlan: yearlyPlan,
      currentEffectiveValue: MoneyVO.create({ amount: 499, currency: Currency.INR }),
      atDate: upgradeAt,
    });

    expect(result.unusedValue.amount).toBe(465.73);
    expect(result.upgradeAmount.amount).toBe(3433.27);
    expect(result.newEffectiveValue.amount).toBe(3899);
    expect(result.newPeriodStart.getTime()).toBe(upgradeAt.getTime());
    expect(result.newPeriodEnd.getFullYear()).toBe(2027);
  });

  it('calculates Monthly (30d) to Quarterly upgrade after 10 days', () => {
    const start = new Date('2026-03-01T00:00:00.000Z');
    const end = new Date(start.getTime() + 30 * DAY_MS);
    const upgradeAt = new Date(start.getTime() + 10 * DAY_MS);
    const sub = buildSubscription({ planId: monthlyPlan.id, start, end, effectiveValue: 499 });

    const result = SubscriptionProrationPolicy.calculate({
      currentSubscription: sub,
      currentPlan: monthlyPlan,
      targetPlan: quarterlyPlan,
      currentEffectiveValue: MoneyVO.create({ amount: 499, currency: Currency.INR }),
      atDate: upgradeAt,
    });

    expect(result.unusedValue.amount).toBe(332.67);
    expect(result.upgradeAmount.amount).toBe(966.33);
    expect(result.newEffectiveValue.amount).toBe(1299);
  });

  it('calculates Quarterly (90d) to Yearly upgrade after 30 days using effectiveValue', () => {
    const start = new Date('2026-03-01T00:00:00.000Z');
    const end = new Date(start.getTime() + 90 * DAY_MS);
    const upgradeAt = new Date(start.getTime() + 30 * DAY_MS);
    const sub = buildSubscription({ planId: quarterlyPlan.id, start, end, effectiveValue: 1299 });

    const result = SubscriptionProrationPolicy.calculate({
      currentSubscription: sub,
      currentPlan: quarterlyPlan,
      targetPlan: yearlyPlan,
      currentEffectiveValue: MoneyVO.create({ amount: 1299, currency: Currency.INR }),
      atDate: upgradeAt,
    });

    expect(result.unusedValue.amount).toBe(866);
    expect(result.upgradeAmount.amount).toBe(3033);
  });

  it('clamps payable upgrade amount to zero when unused credit exceeds discounted target price', () => {
    const discountedYearly = buildPlan('plan-y-promo', 'Annual Promo', BillingPeriod.ANNUAL, 3899, 80);
    const start = new Date('2026-03-01T00:00:00.000Z');
    const end = new Date(start.getTime() + 90 * DAY_MS);
    const upgradeAt = new Date(start.getTime() + 10 * DAY_MS);
    const sub = buildSubscription({ planId: quarterlyPlan.id, start, end, effectiveValue: 1299 });

    const result = SubscriptionProrationPolicy.calculate({
      currentSubscription: sub,
      currentPlan: quarterlyPlan,
      targetPlan: discountedYearly,
      currentEffectiveValue: MoneyVO.create({ amount: 1299, currency: Currency.INR }),
      atDate: upgradeAt,
    });

    expect(result.targetPlanPrice.amount).toBe(779.8);
    expect(result.unusedValue.amount).toBe(1154.67);
    expect(result.upgradeAmount.amount).toBe(0);
  });

  it('rejects downgrades and same-plan upgrades', () => {
    const start = new Date('2026-03-01T00:00:00.000Z');
    const end = new Date(start.getTime() + 90 * DAY_MS);
    const atDate = new Date(start.getTime() + 10 * DAY_MS);
    const quarterlySub = buildSubscription({ planId: quarterlyPlan.id, start, end, effectiveValue: 1299 });

    expect(() =>
      SubscriptionProrationPolicy.calculate({
        currentSubscription: quarterlySub,
        currentPlan: quarterlyPlan,
        targetPlan: monthlyPlan,
        currentEffectiveValue: MoneyVO.create({ amount: 1299, currency: Currency.INR }),
        atDate,
      }),
    ).toThrow(new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.DOWNGRADE_NOT_ALLOWED).message);

    expect(() =>
      SubscriptionProrationPolicy.calculate({
        currentSubscription: quarterlySub,
        currentPlan: quarterlyPlan,
        targetPlan: quarterlyPlan,
        currentEffectiveValue: MoneyVO.create({ amount: 1299, currency: Currency.INR }),
        atDate,
      }),
    ).toThrow(
      new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.SAME_PLAN_UPGRADE_NOT_ALLOWED).message,
    );
  });

  it('rejects expired subscriptions', () => {
    const start = new Date('2026-03-01T00:00:00.000Z');
    const end = new Date(start.getTime() + 30 * DAY_MS);
    const afterExpiry = new Date(end.getTime() + 1000);
    const sub = buildSubscription({ planId: monthlyPlan.id, start, end, effectiveValue: 499 });

    expect(() =>
      SubscriptionProrationPolicy.calculate({
        currentSubscription: sub,
        currentPlan: monthlyPlan,
        targetPlan: yearlyPlan,
        currentEffectiveValue: MoneyVO.create({ amount: 499, currency: Currency.INR }),
        atDate: afterExpiry,
      }),
    ).toThrow(
      new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.SUBSCRIPTION_EXPIRED_FOR_PRORATION)
        .message,
    );
  });
});
