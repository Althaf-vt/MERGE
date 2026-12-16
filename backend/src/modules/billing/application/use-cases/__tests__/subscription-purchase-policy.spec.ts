import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import type { IDomainEventPublisher } from '../../../../../shared/domain/events/domain-event-publisher.interface';
import type {
  IMonetizationSettingsFacade,
  MonetizationPolicyDto,
} from '../../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import { BILLING_ERROR_MESSAGES } from '../../../domain/constants/billing-error-messages.constants';
import { SubscriptionPlan } from '../../../domain/entities/subscription-plan.entity';
import { UserSubscription } from '../../../domain/entities/user-subscription.entity';
import { AutoRenewalAction, BillingPeriod, Currency } from '../../../domain/enums/billing.enums';
import type { IBillingTransactionRepository } from '../../../domain/interfaces/billing-transaction-repository.interface';
import type { ISubscriptionPlanRepository } from '../../../domain/interfaces/subscription-plan-repository.interface';
import type { IUserSubscriptionRepository } from '../../../domain/interfaces/user-subscription-repository.interface';
import { ProcessSubscriptionRenewalsUseCase } from '../process-subscription-renewals.use-case';
import { SubscribeUserUseCase } from '../subscribe-user.use-case';
import { ToggleAutoRenewalUseCase } from '../toggle-auto-renewal.use-case';

const PLAN_AMOUNT_INR = 499;
const PRIORITY_CREDIT_COST = 1;
const MILLISECONDS_PER_DAY = 86_400_000;
const PAST_PERIOD_DAYS = 30;
const DUE_DAYS_AGO = 1;

const createMonetizationPolicy = (
  overrides: Partial<MonetizationPolicyDto> = {},
): MonetizationPolicyDto => ({
  subscriptionsEnabled: true,
  priorityCreditsEnabled: true,
  priorityIntroCreditCost: PRIORITY_CREDIT_COST,
  allowSubscriptionPurchases: true,
  allowCreditPurchases: true,
  ...overrides,
});

const createPlanFixture = (): SubscriptionPlan =>
  SubscriptionPlan.create({
    id: 'plan-1',
    name: 'Pro Monthly',
    code: 'PRO_MONTHLY',
    billingPeriod: BillingPeriod.MONTHLY,
    price: { amount: PLAN_AMOUNT_INR, currency: Currency.INR },
    entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
  });

const createDueSubscriptionFixture = (autoRenew: boolean): UserSubscription => {
  const now = Date.now();
  return UserSubscription.subscribe({
    id: 'sub-due',
    userId: 'user-1',
    planId: 'plan-1',
    entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
    periodStart: new Date(now - PAST_PERIOD_DAYS * MILLISECONDS_PER_DAY),
    periodEnd: new Date(now - DUE_DAYS_AGO * MILLISECONDS_PER_DAY),
    autoRenew,
  });
};

const createActiveSubscriptionFixture = (autoRenew: boolean): UserSubscription => {
  const now = Date.now();
  return UserSubscription.subscribe({
    id: 'sub-active',
    userId: 'user-1',
    planId: 'plan-1',
    entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
    periodStart: new Date(now - DUE_DAYS_AGO * MILLISECONDS_PER_DAY),
    periodEnd: new Date(now + PAST_PERIOD_DAYS * MILLISECONDS_PER_DAY),
    autoRenew,
  });
};

describe('Batch 13: Direct subscription and renewal policy', () => {
  const createDeps = (policyOverrides: Partial<MonetizationPolicyDto> = {}) => {
    const monetizationFacade: jest.Mocked<IMonetizationSettingsFacade> = {
      getMonetizationPolicy: jest.fn().mockResolvedValue(createMonetizationPolicy(policyOverrides)),
    };
    const userSubRepo = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findActiveByUserId: jest.fn(),
      findSubscriptionsDueForRenewal: jest.fn().mockResolvedValue([]),
      findExpiredSubscriptions: jest.fn(),
      create: jest.fn().mockImplementation(async (sub: UserSubscription) => sub),
      update: jest.fn().mockImplementation(async (sub: UserSubscription) => sub),
      markAsUpgradedAtomically: jest.fn(),
    } as unknown as jest.Mocked<IUserSubscriptionRepository>;
    const planRepo = {
      findById: jest.fn().mockResolvedValue(createPlanFixture()),
    } as unknown as jest.Mocked<ISubscriptionPlanRepository>;
    const txRepo = {
      create: jest.fn().mockImplementation(async (tx) => tx),
    } as unknown as jest.Mocked<IBillingTransactionRepository>;
    const eventPublisher: jest.Mocked<IDomainEventPublisher> = {
      publish: jest.fn().mockResolvedValue(undefined),
    };

    return {
      monetizationFacade,
      userSubRepo,
      planRepo,
      txRepo,
      eventPublisher,
      subscribeUser: new SubscribeUserUseCase(userSubRepo, planRepo, txRepo, eventPublisher, monetizationFacade),
      toggleAutoRenewal: new ToggleAutoRenewalUseCase(userSubRepo, monetizationFacade),
      processRenewals: new ProcessSubscriptionRenewalsUseCase(userSubRepo, planRepo, txRepo, monetizationFacade),
    };
  };

  it('blocks direct subscription unless both subscription flags allow buying', async () => {
    const deps = createDeps({ subscriptionsEnabled: false });

    await expect(deps.subscribeUser.execute('user-1', { planId: 'plan-1' })).rejects.toThrow(
      BILLING_ERROR_MESSAGES.KILL_SWITCH_SUBSCRIPTIONS_DISABLED,
    );

    deps.monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(
      createMonetizationPolicy({ allowSubscriptionPurchases: false }),
    );
    await expect(deps.subscribeUser.execute('user-1', { planId: 'plan-1' })).rejects.toThrow(
      BILLING_ERROR_MESSAGES.SUBSCRIPTION_PURCHASES_DISABLED,
    );
    expect(deps.userSubRepo.create).not.toHaveBeenCalled();

    deps.monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(createMonetizationPolicy());
    const created = await deps.subscribeUser.execute('user-1', { planId: 'plan-1' });
    expect(created.planId).toBe('plan-1');
    expect(deps.userSubRepo.create).toHaveBeenCalledTimes(1);
  });

  it('blocks enabling auto-renew when buying is disabled while permitting turning auto-renew off', async () => {
    const deps = createDeps({ subscriptionsEnabled: false, allowSubscriptionPurchases: false });
    deps.userSubRepo.findActiveByUserId.mockResolvedValueOnce(createActiveSubscriptionFixture(false));

    await expect(deps.toggleAutoRenewal.execute('user-1', { autoRenew: true })).rejects.toThrow(
      BILLING_ERROR_MESSAGES.KILL_SWITCH_SUBSCRIPTIONS_DISABLED,
    );
    expect(deps.userSubRepo.update).not.toHaveBeenCalled();

    deps.userSubRepo.findActiveByUserId.mockResolvedValueOnce(createActiveSubscriptionFixture(true));
    const disabled = await deps.toggleAutoRenewal.execute('user-1', { autoRenew: false });
    expect(disabled.autoRenew).toBe(false);
    expect(deps.userSubRepo.update).toHaveBeenCalledTimes(1);
  });

  it('halts renewal charges while disabled, keeps expiration working, and renews on retry once re-enabled', async () => {
    const deps = createDeps({ allowSubscriptionPurchases: false });
    const dueAutoRenewSub = createDueSubscriptionFixture(true);
    const dueCanceledSub = createDueSubscriptionFixture(false);
    deps.userSubRepo.findSubscriptionsDueForRenewal.mockResolvedValueOnce([dueAutoRenewSub, dueCanceledSub]);

    const disabledBatch = await deps.processRenewals.execute();
    expect(disabledBatch.renewedCount).toBe(0);
    expect(disabledBatch.expiredCount).toBe(1);
    expect(disabledBatch.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          subscriptionId: dueAutoRenewSub.id,
          action: AutoRenewalAction.SKIPPED,
          reason: BILLING_ERROR_MESSAGES.SUBSCRIPTION_PURCHASES_DISABLED,
        }),
        expect.objectContaining({
          subscriptionId: dueCanceledSub.id,
          action: AutoRenewalAction.EXPIRED,
        }),
      ]),
    );
    expect(deps.txRepo.create).not.toHaveBeenCalled();

    deps.monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(createMonetizationPolicy());
    deps.userSubRepo.findSubscriptionsDueForRenewal.mockResolvedValueOnce([dueAutoRenewSub]);
    const retryBatch = await deps.processRenewals.execute();
    expect(retryBatch.renewedCount).toBe(1);
    expect(deps.txRepo.create).toHaveBeenCalledTimes(1);
  });
});
