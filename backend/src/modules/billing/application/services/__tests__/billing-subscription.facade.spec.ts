import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import type {
  IMonetizationSettingsFacade,
  MonetizationPolicyDto,
} from '../../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import { SubscriptionPlan } from '../../../domain/entities/subscription-plan.entity';
import { BillingPeriod, Currency, SubscriptionStatus } from '../../../domain/enums/billing.enums';
import type { ISubscriptionPlanRepository } from '../../../domain/interfaces/subscription-plan-repository.interface';
import type { UserSubscriptionResponseDto } from '../../dtos/user-subscription-response.dto';
import type { IGetUserSubscriptionUseCase } from '../../interfaces/subscription-lifecycle.use-cases.interface';
import { GetActiveUserEntitlementsUseCase } from '../../use-cases/get-active-user-entitlements.use-case';
import { GetSubscriptionPlansUseCase } from '../../use-cases/get-subscription-plans.use-case';
import { BillingSubscriptionFacade } from '../billing-subscription.facade';

const PLAN_AMOUNT_PAISE = 99_900;
const SORT_ORDER_FIRST = 1;
const PRIORITY_CREDIT_COST = 1;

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

const createPlanFixture = (isActive = true): SubscriptionPlan =>
  new SubscriptionPlan({
    id: isActive ? 'plan-active' : 'plan-inactive',
    name: isActive ? 'Pro Monthly' : 'Legacy Plan',
    code: isActive ? 'PRO_MONTHLY' : 'LEGACY_PLAN',
    billingPeriod: BillingPeriod.MONTHLY,
    price: { amount: PLAN_AMOUNT_PAISE, currency: Currency.INR },
    entitlements: [
      SubscriptionEntitlement.SCENE_PARTNER_ACCESS,
      SubscriptionEntitlement.ADVANCED_DISCOVERY_FILTERS,
    ],
    sortOrder: SORT_ORDER_FIRST,
    isActive,
  });

const createActiveSubscriptionFixture = (): UserSubscriptionResponseDto => ({
  id: 'sub-1',
  userId: 'user-1',
  planId: 'plan-active',
  status: SubscriptionStatus.ACTIVE,
  currentPeriodStart: new Date('2026-01-01T00:00:00.000Z'),
  currentPeriodEnd: new Date('2026-02-01T00:00:00.000Z'),
  autoRenew: true,
  canceledAt: null,
  cancelReason: null,
  paymentMethodRef: null,
  entitlements: [
    SubscriptionEntitlement.SCENE_PARTNER_ACCESS,
    SubscriptionEntitlement.ADVANCED_DISCOVERY_FILTERS,
  ],
  isActive: true,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
});

describe('Batch 11: Subscription catalog and entitlements', () => {
  const createDeps = (policyOverrides: Partial<MonetizationPolicyDto> = {}) => {
    const monetizationFacade: jest.Mocked<IMonetizationSettingsFacade> = {
      getMonetizationPolicy: jest.fn().mockResolvedValue(createMonetizationPolicy(policyOverrides)),
    };
    const planRepository = {
      findActive: jest.fn().mockResolvedValue([createPlanFixture(true)]),
      findAll: jest.fn().mockResolvedValue([createPlanFixture(true), createPlanFixture(false)]),
    } as unknown as jest.Mocked<ISubscriptionPlanRepository>;
    const getUserSubscriptionUseCase: jest.Mocked<IGetUserSubscriptionUseCase> = {
      execute: jest.fn().mockResolvedValue(createActiveSubscriptionFixture()),
    };

    const getActiveEntitlementsUseCase = new GetActiveUserEntitlementsUseCase(
      getUserSubscriptionUseCase,
      monetizationFacade,
    );

    return {
      monetizationFacade,
      planRepository,
      getUserSubscriptionUseCase,
      getSubscriptionPlans: new GetSubscriptionPlansUseCase(planRepository, monetizationFacade),
      subscriptionFacade: new BillingSubscriptionFacade(getUserSubscriptionUseCase, getActiveEntitlementsUseCase),
    };
  };

  it('hides the user plan catalog when subscriptionsEnabled is false while preserving admin inventory', async () => {
    const deps = createDeps({ subscriptionsEnabled: false });

    const userCatalog = await deps.getSubscriptionPlans.execute(false);
    expect(userCatalog).toEqual([]);
    expect(deps.planRepository.findActive).not.toHaveBeenCalled();

    const adminCatalog = await deps.getSubscriptionPlans.execute(true);
    expect(adminCatalog).toHaveLength(2);
    expect(deps.planRepository.findAll).toHaveBeenCalledTimes(1);
  });

  it('keeps the user plan catalog visible when only allowSubscriptionPurchases is false', async () => {
    const deps = createDeps({ subscriptionsEnabled: true, allowSubscriptionPurchases: false });

    const userCatalog = await deps.getSubscriptionPlans.execute(false);
    expect(userCatalog).toHaveLength(1);
    expect(userCatalog[0].code).toBe('PRO_MONTHLY');
  });

  it('denies effective entitlements when subscriptionsEnabled is false while keeping active plan visible for management', async () => {
    const deps = createDeps({ subscriptionsEnabled: false });

    await expect(deps.subscriptionFacade.getEntitlements('user-1')).resolves.toEqual([]);
    await expect(
      deps.subscriptionFacade.hasEntitlement('user-1', SubscriptionEntitlement.ADVANCED_DISCOVERY_FILTERS),
    ).resolves.toBe(false);
    await expect(deps.subscriptionFacade.canStartSession('user-1')).resolves.toBe(false);

    await expect(deps.subscriptionFacade.hasActiveSubscription('user-1')).resolves.toBe(true);
    await expect(deps.subscriptionFacade.getActiveSubscriptionDetails('user-1')).resolves.toMatchObject({
      id: 'sub-1',
      isActive: true,
    });
  });

  it('preserves consistent effective entitlements across getEntitlements and hasEntitlement when only purchases are disabled', async () => {
    const deps = createDeps({ subscriptionsEnabled: true, allowSubscriptionPurchases: false });

    const entitlements = await deps.subscriptionFacade.getEntitlements('user-1');
    expect(entitlements).toEqual([
      SubscriptionEntitlement.SCENE_PARTNER_ACCESS,
      SubscriptionEntitlement.ADVANCED_DISCOVERY_FILTERS,
    ]);
    await expect(
      deps.subscriptionFacade.hasEntitlement('user-1', SubscriptionEntitlement.ADVANCED_DISCOVERY_FILTERS),
    ).resolves.toBe(true);
    await expect(deps.subscriptionFacade.canStartSession('user-1')).resolves.toBe(true);
  });
});
