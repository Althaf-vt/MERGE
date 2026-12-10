import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import { BILLING_ERROR_MESSAGES } from '../../constants/billing-error-messages.constants';
import { Currency, SubscriptionStatus } from '../../enums/billing.enums';
import { UserSubscription } from '../user-subscription.entity';

describe('UserSubscription.markUpgraded', () => {
  const start = new Date('2026-03-01T00:00:00.000Z');
  const end = new Date('2026-03-31T00:00:00.000Z');
  const upgradeDate = new Date('2026-03-11T00:00:00.000Z');

  it('marks an ACTIVE subscription as UPGRADED, disables autoRenew, and deactivates isActive()', () => {
    const sub = UserSubscription.subscribe({
      id: 'sub-old',
      userId: 'user-1',
      planId: 'plan-monthly',
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
      periodStart: start,
      periodEnd: end,
      autoRenew: true,
      effectiveValue: { amount: 499, currency: Currency.INR },
      amountPaid: { amount: 499, currency: Currency.INR },
    });

    sub.markUpgraded('sub-new', upgradeDate);

    expect(sub.status).toBe(SubscriptionStatus.UPGRADED);
    expect(sub.autoRenew).toBe(false);
    expect(sub.upgradedToSubscriptionId).toBe('sub-new');
    expect(sub.upgradedAt?.getTime()).toBe(upgradeDate.getTime());
    expect(sub.isActive(upgradeDate)).toBe(false);
  });

  it('allows upgrading a CANCELED subscription that is still within its active period', () => {
    const sub = UserSubscription.create({
      id: 'sub-canceled',
      userId: 'user-1',
      planId: 'plan-monthly',
      status: SubscriptionStatus.CANCELED,
      currentPeriodStart: start,
      currentPeriodEnd: end,
      autoRenew: false,
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
    });

    sub.markUpgraded('sub-new', upgradeDate);

    expect(sub.status).toBe(SubscriptionStatus.UPGRADED);
    expect(sub.upgradedToSubscriptionId).toBe('sub-new');
  });

  it('throws when trying to upgrade an already UPGRADED subscription', () => {
    const sub = UserSubscription.subscribe({
      id: 'sub-old',
      userId: 'user-1',
      planId: 'plan-monthly',
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
      periodStart: start,
      periodEnd: end,
    });

    sub.markUpgraded('sub-new', upgradeDate);

    expect(() => sub.markUpgraded('sub-another', upgradeDate)).toThrow(
      BILLING_ERROR_MESSAGES.SUBSCRIPTION_ALREADY_UPGRADED,
    );
  });

  it('throws when trying to upgrade an EXPIRED or INACTIVE subscription', () => {
    const expiredSub = UserSubscription.create({
      id: 'sub-exp',
      userId: 'user-1',
      planId: 'plan-monthly',
      status: SubscriptionStatus.EXPIRED,
      currentPeriodStart: start,
      currentPeriodEnd: end,
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
    });

    expect(() => expiredSub.markUpgraded('sub-new', upgradeDate)).toThrow(
      BILLING_ERROR_MESSAGES.SUBSCRIPTION_EXPIRED_FOR_PRORATION,
    );
  });
});
