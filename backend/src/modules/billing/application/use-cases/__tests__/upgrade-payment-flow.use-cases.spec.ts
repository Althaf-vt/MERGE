import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import { IDomainEventPublisher } from '../../../../../shared/domain/events/domain-event-publisher.interface';
import { LUMEN_PREREQ_EVENTS } from '../../../../../shared/domain/events/lumen-prereq-events.contract';
import type { IMonetizationSettingsFacade } from '../../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { MonetizationSettingsProps } from '../../../../system-settings/domain/interfaces/system-settings.types';
import { BILLING_ERROR_MESSAGES } from '../../../domain/constants/billing-error-messages.constants';
import { PAYMENT_MESSAGES } from '../../../domain/constants/billing.constants';
import { BillingTransaction } from '../../../domain/entities/billing-transaction.entity';
import { SubscriptionPlan } from '../../../domain/entities/subscription-plan.entity';
import { UserSubscription } from '../../../domain/entities/user-subscription.entity';
import {
  BillingItemType,
  BillingPeriod,
  BillingTransactionType,
  Currency,
  PaymentEnvironment,
  SubscriptionStatus,
  TransactionStatus,
} from '../../../domain/enums/billing.enums';
import { IBillingTransactionRepository } from '../../../domain/interfaces/billing-transaction-repository.interface';
import { ICreditAccountRepository } from '../../../domain/interfaces/credit-account-repository.interface';
import { ICreditPackRepository } from '../../../domain/interfaces/credit-pack-repository.interface';
import { ISubscriptionPlanRepository } from '../../../domain/interfaces/subscription-plan-repository.interface';
import { IUserSubscriptionRepository } from '../../../domain/interfaces/user-subscription-repository.interface';
import { IPaymentGateway, VerifyPaymentSignatureParams } from '../../interfaces/payment-gateway.interface';
import { CreatePaymentOrderUseCase } from '../create-payment-order.use-case';
import { PreviewSubscriptionUpgradeUseCase } from '../preview-subscription-upgrade.use-case';
import { VerifyPaymentUseCase } from '../verify-payment.use-case';

const DAY_MS = 1000 * 60 * 60 * 24;

function makePlan(id: string, name: string, period: BillingPeriod, amount: number): SubscriptionPlan {
  return SubscriptionPlan.create({
    id,
    name,
    code: `PLAN_${period}`,
    billingPeriod: period,
    price: { amount, currency: Currency.INR },
    entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
  });
}

describe('Prorated Upgrade Application Use Cases', () => {
  const monthlyPlan = makePlan('plan-m', 'Monthly Premium', BillingPeriod.MONTHLY, 499);
  const yearlyPlan = makePlan('plan-y', 'Annual VIP', BillingPeriod.ANNUAL, 3899);

  let userSubRepo: jest.Mocked<IUserSubscriptionRepository>;
  let planRepo: jest.Mocked<ISubscriptionPlanRepository>;
  let txRepo: jest.Mocked<IBillingTransactionRepository>;
  let creditPackRepo: jest.Mocked<ICreditPackRepository>;
  let creditAccountRepo: jest.Mocked<ICreditAccountRepository>;
  let paymentGateway: jest.Mocked<IPaymentGateway>;
  let monetizationFacade: jest.Mocked<IMonetizationSettingsFacade>;

  const createMonetizationPolicy = (
    overrides: Partial<MonetizationSettingsProps> = {},
  ): MonetizationSettingsProps => ({
    subscriptionsEnabled: true,
    priorityCreditsEnabled: true,
    priorityIntroCreditCost: 1,
    allowSubscriptionPurchases: true,
    allowCreditPurchases: true,
    ...overrides,
  });

  beforeEach(() => {
    userSubRepo = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      findActiveByUserId: jest.fn(),
      findSubscriptionsDueForRenewal: jest.fn(),
      findExpiredSubscriptions: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      markAsUpgradedAtomically: jest.fn(),
      countActiveSubscriptions: jest.fn(),
    };
    planRepo = {
      findById: jest.fn(),
      findByCode: jest.fn(),
      findByNormalizedName: jest.fn(),
      findAll: jest.fn(),
      findActive: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
    txRepo = {
      findById: jest.fn(),
      findByGatewayOrderId: jest.fn(),
      findByGatewayPaymentId: jest.fn(),
      findByReceiptNumber: jest.fn(),
      findByUserId: jest.fn(),
      findLatestCompletedSubscriptionTransaction: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      getRevenueMetrics: jest.fn(),
      getDailyRevenueTrend: jest.fn(),
      findRecentTransactions: jest.fn(),
    };
    creditPackRepo = {
      findById: jest.fn(),
      findByCode: jest.fn(),
      findByNormalizedName: jest.fn(),
      findAll: jest.fn(),
      findListed: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
    creditAccountRepo = {
      findById: jest.fn(),
      findByUserId: jest.fn(),
      getOrCreate: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
    paymentGateway = {
      environment: PaymentEnvironment.TEST,
      createOrder: jest.fn(),
      verifyPaymentSignature: jest.fn(),
    };
    monetizationFacade = {
      getMonetizationPolicy: jest.fn().mockResolvedValue(createMonetizationPolicy()),
    };
  });

  it('PreviewSubscriptionUpgradeUseCase falls back to latest completed tx when effectiveValue is null', async () => {
    const start = new Date(Date.now() - 10 * DAY_MS);
    const end = new Date(start.getTime() + 30 * DAY_MS);
    const legacySub = UserSubscription.create({
      id: 'sub-legacy',
      userId: 'user-1',
      planId: monthlyPlan.id,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: start,
      currentPeriodEnd: end,
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
      effectiveValue: null,
    });
    const legacyTx = BillingTransaction.create({
      id: 'tx-legacy',
      userId: 'user-1',
      type: BillingTransactionType.SUBSCRIPTION_PURCHASE,
      status: TransactionStatus.COMPLETED,
      amount: { amount: 400, currency: Currency.INR },
      creditsDelta: 0,
      description: 'Legacy discounted purchase',
      referenceId: monthlyPlan.id,
    });

    planRepo.findById.mockImplementation((id) => Promise.resolve(id === yearlyPlan.id ? yearlyPlan : monthlyPlan));
    userSubRepo.findActiveByUserId.mockResolvedValue(legacySub);
    txRepo.findLatestCompletedSubscriptionTransaction.mockResolvedValue(legacyTx);

    const useCase = new PreviewSubscriptionUpgradeUseCase(userSubRepo, planRepo, txRepo);
    const preview = await useCase.execute('user-1', yearlyPlan.id);

    expect(preview.isEligible).toBe(true);
    expect(preview.currentEffectiveValue).toBe(400);
    expect(preview.payableAmount).toBeLessThan(3899);
    expect(preview.unusedCreditAmount).toBeGreaterThan(0);
  });

  it('CreatePaymentOrderUseCase charges prorated amount and locks a PENDING transaction quote', async () => {
    const start = new Date(Date.now() - 15 * DAY_MS);
    const end = new Date(start.getTime() + 30 * DAY_MS);
    const activeSub = UserSubscription.subscribe({
      id: 'sub-active',
      userId: 'user-1',
      planId: monthlyPlan.id,
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
      periodStart: start,
      periodEnd: end,
      effectiveValue: { amount: 500, currency: Currency.INR },
    });

    const createTxMock = jest.fn((tx: BillingTransaction) => Promise.resolve(tx));
    txRepo.create = createTxMock;

    planRepo.findById.mockImplementation((id) => Promise.resolve(id === yearlyPlan.id ? yearlyPlan : monthlyPlan));
    userSubRepo.findActiveByUserId.mockResolvedValue(activeSub);
    paymentGateway.createOrder.mockImplementation((params) =>
      Promise.resolve({
        orderId: 'order_123',
        amount: params.amount,
        currency: params.currency,
        keyId: 'rzp_test',
      }),
    );

    const useCase = new CreatePaymentOrderUseCase(
      paymentGateway,
      planRepo,
      creditPackRepo,
      userSubRepo,
      txRepo,
      monetizationFacade,
    );
    const order = await useCase.execute('user-1', { itemId: yearlyPlan.id, itemType: BillingItemType.PLAN });

    expect(order.isUpgrade).toBe(true);
    expect(order.amount).toBeCloseTo(3649, 0);
    expect(order.prorationCreditAmount).toBeCloseTo(250, 0);
    expect(createTxMock).toHaveBeenCalledTimes(1);
    const savedTx = createTxMock.mock.calls[0][0];
    expect(savedTx.status).toBe(TransactionStatus.PENDING);
    expect(savedTx.type).toBe(BillingTransactionType.SUBSCRIPTION_UPGRADE);
    expect(savedTx.metadata?.sourceSubscriptionId).toBe('sub-active');
  });

  it('VerifyPaymentUseCase marks old sub UPGRADED, creates new ACTIVE sub, and logs actual paid amount', async () => {
    const start = new Date(Date.now() - 10 * DAY_MS);
    const end = new Date(start.getTime() + 30 * DAY_MS);
    const oldSub = UserSubscription.subscribe({
      id: 'sub-old',
      userId: 'user-1',
      planId: monthlyPlan.id,
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
      periodStart: start,
      periodEnd: end,
      effectiveValue: { amount: 499, currency: Currency.INR },
    });
    const pendingTx = BillingTransaction.createPendingPlanOrder({
      id: 'tx-pending',
      userId: 'user-1',
      planId: yearlyPlan.id,
      planName: yearlyPlan.name,
      fromPlanName: monthlyPlan.name,
      isUpgrade: true,
      payableAmount: yearlyPlan.price.subtract(oldSub.effectiveValue!),
      gatewayOrderId: 'order_123',
      metadata: {
        isUpgrade: true,
        sourceSubscriptionId: oldSub.id,
        targetPlanEffectiveAmount: 3899,
        unusedCreditAmount: 332.67,
        payableAmount: 3566.33,
      },
    });

    const markUpgradedMock = jest.fn((sub: UserSubscription) => Promise.resolve(sub));
    const createSubMock = jest.fn((sub: UserSubscription) => Promise.resolve(sub));
    const updateTxMock = jest.fn((tx: BillingTransaction) => Promise.resolve(tx));
    userSubRepo.markAsUpgradedAtomically = markUpgradedMock;
    userSubRepo.create = createSubMock;
    txRepo.update = updateTxMock;

    txRepo.findByGatewayPaymentId.mockResolvedValue(null);
    paymentGateway.verifyPaymentSignature.mockReturnValue(true);
    planRepo.findById.mockResolvedValue(yearlyPlan);
    txRepo.findByGatewayOrderId.mockResolvedValue(pendingTx);
    userSubRepo.findById.mockResolvedValue(oldSub);

    const publishMock = jest.fn().mockResolvedValue(undefined);
    const eventPublisher: IDomainEventPublisher = {
      publish: publishMock,
    };

    const useCase = new VerifyPaymentUseCase(
      paymentGateway,
      planRepo,
      creditPackRepo,
      userSubRepo,
      creditAccountRepo,
      txRepo,
      eventPublisher,
      monetizationFacade,
    );
    const result = await useCase.execute('user-1', {
      orderId: 'order_123',
      paymentId: 'pay_123',
      signature: 'sig_valid',
      itemId: yearlyPlan.id,
      itemType: BillingItemType.PLAN,
    });

    expect(result.success).toBe(true);
    expect(publishMock).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: LUMEN_PREREQ_EVENTS.SUBSCRIPTION_ACTIVATED,
        userId: 'user-1',
        planId: yearlyPlan.id,
      }),
    );
    expect(markUpgradedMock).toHaveBeenCalledTimes(1);
    const createdSub = createSubMock.mock.calls[0][0];
    expect(createdSub.planId).toBe(yearlyPlan.id);
    expect(createdSub.effectiveValue?.amount).toBe(3899);
    expect(createdSub.amountPaid?.amount).toBe(3566.33);
    expect(createdSub.previousSubscriptionId).toBe('sub-old');
    expect(updateTxMock).toHaveBeenCalledTimes(1);
    expect(pendingTx.status).toBe(TransactionStatus.COMPLETED);
    expect(pendingTx.amount?.amount).toBe(3400);
  });

  it('VerifyPaymentUseCase returns early for idempotent duplicate paymentId and rejects concurrent upgrade conflict', async () => {
    const completedTx = BillingTransaction.create({
      id: 'tx-done',
      userId: 'user-1',
      type: BillingTransactionType.SUBSCRIPTION_UPGRADE,
      status: TransactionStatus.COMPLETED,
      amount: { amount: 3400, currency: Currency.INR },
      creditsDelta: 0,
      description: 'Done',
      referenceId: 'sub-new',
      gatewayPaymentId: 'pay_dup',
    });

    const verifySigMock = jest.fn((params: VerifyPaymentSignatureParams) => {
      void params;
      return true;
    });
    paymentGateway.verifyPaymentSignature = verifySigMock;
    txRepo.findByGatewayPaymentId.mockResolvedValue(completedTx);
    const eventPublisher: IDomainEventPublisher = {
      publish: jest.fn().mockResolvedValue(undefined),
    };
    const useCase = new VerifyPaymentUseCase(
      paymentGateway,
      planRepo,
      creditPackRepo,
      userSubRepo,
      creditAccountRepo,
      txRepo,
      eventPublisher,
      monetizationFacade,
    );

    const dupResult = await useCase.execute('user-1', {
      orderId: 'order_123',
      paymentId: 'pay_dup',
      signature: 'sig',
      itemId: yearlyPlan.id,
      itemType: BillingItemType.PLAN,
    });

    expect(dupResult.message).toBe(PAYMENT_MESSAGES.PAYMENT_ALREADY_VERIFIED);
    expect(verifySigMock).not.toHaveBeenCalled();

    // Conflict when markAsUpgradedAtomically returns null
    const start = new Date(Date.now() - 10 * DAY_MS);
    const end = new Date(start.getTime() + 30 * DAY_MS);
    const oldSub = UserSubscription.subscribe({
      id: 'sub-old',
      userId: 'user-1',
      planId: monthlyPlan.id,
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
      periodStart: start,
      periodEnd: end,
    });
    const pendingTx = BillingTransaction.createPendingPlanOrder({
      id: 'tx-pending-2',
      userId: 'user-1',
      planId: yearlyPlan.id,
      planName: yearlyPlan.name,
      fromPlanName: monthlyPlan.name,
      isUpgrade: true,
      payableAmount: yearlyPlan.price,
      gatewayOrderId: 'order_456',
      metadata: {
        isUpgrade: true,
        sourceSubscriptionId: oldSub.id,
        targetPlanEffectiveAmount: 3899,
        unusedCreditAmount: 0,
        payableAmount: 3899,
      },
    });

    txRepo.findByGatewayPaymentId.mockResolvedValue(null);
    paymentGateway.verifyPaymentSignature.mockReturnValue(true);
    planRepo.findById.mockResolvedValue(yearlyPlan);
    txRepo.findByGatewayOrderId.mockResolvedValue(pendingTx);
    userSubRepo.findById.mockResolvedValue(oldSub);
    userSubRepo.markAsUpgradedAtomically.mockResolvedValue(null);

    await expect(
      useCase.execute('user-1', {
        orderId: 'order_456',
        paymentId: 'pay_456',
        signature: 'sig_valid',
        itemId: yearlyPlan.id,
        itemType: BillingItemType.PLAN,
      }),
    ).rejects.toThrow(BILLING_ERROR_MESSAGES.SUBSCRIPTION_ALREADY_UPGRADED);
  });

  it('blocks CreatePaymentOrderUseCase for each disabled feature or purchase switch by item type', async () => {
    const createOrderUseCase = new CreatePaymentOrderUseCase(
      paymentGateway,
      planRepo,
      creditPackRepo,
      userSubRepo,
      txRepo,
      monetizationFacade,
    );

    monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(
      createMonetizationPolicy({ subscriptionsEnabled: false }),
    );
    await expect(
      createOrderUseCase.execute('user-1', { itemId: monthlyPlan.id, itemType: BillingItemType.PLAN }),
    ).rejects.toThrow(BILLING_ERROR_MESSAGES.KILL_SWITCH_SUBSCRIPTIONS_DISABLED);

    monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(
      createMonetizationPolicy({ allowSubscriptionPurchases: false }),
    );
    await expect(
      createOrderUseCase.execute('user-1', { itemId: monthlyPlan.id, itemType: BillingItemType.PLAN }),
    ).rejects.toThrow(BILLING_ERROR_MESSAGES.SUBSCRIPTION_PURCHASES_DISABLED);

    monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(
      createMonetizationPolicy({ priorityCreditsEnabled: false }),
    );
    await expect(
      createOrderUseCase.execute('user-1', { itemId: 'pack-1', itemType: BillingItemType.CREDIT_PACK }),
    ).rejects.toThrow(BILLING_ERROR_MESSAGES.PRIORITY_CREDITS_DISABLED);

    monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(
      createMonetizationPolicy({ allowCreditPurchases: false }),
    );
    await expect(
      createOrderUseCase.execute('user-1', { itemId: 'pack-1', itemType: BillingItemType.CREDIT_PACK }),
    ).rejects.toThrow(BILLING_ERROR_MESSAGES.KILL_SWITCH_CREDIT_PURCHASES_DISABLED);

    expect(paymentGateway.createOrder).not.toHaveBeenCalled();
  });

  it('blocks first-time VerifyPaymentUseCase fulfillment when policy turns off after order creation while preserving idempotency', async () => {
    const eventPublisher: jest.Mocked<IDomainEventPublisher> = { publish: jest.fn() };
    const verifyUseCase = new VerifyPaymentUseCase(
      paymentGateway,
      planRepo,
      creditPackRepo,
      userSubRepo,
      creditAccountRepo,
      txRepo,
      eventPublisher,
      monetizationFacade,
    );

    txRepo.findByGatewayPaymentId.mockResolvedValue(null);
    paymentGateway.verifyPaymentSignature.mockReturnValue(true);

    monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(
      createMonetizationPolicy({ allowSubscriptionPurchases: false }),
    );
    await expect(
      verifyUseCase.execute('user-1', {
        orderId: 'order_precreated_plan',
        paymentId: 'pay_precreated_plan',
        signature: 'sig_valid',
        itemId: yearlyPlan.id,
        itemType: BillingItemType.PLAN,
      }),
    ).rejects.toThrow(BILLING_ERROR_MESSAGES.SUBSCRIPTION_PURCHASES_DISABLED);
    expect(userSubRepo.create).not.toHaveBeenCalled();
    expect(userSubRepo.markAsUpgradedAtomically).not.toHaveBeenCalled();

    monetizationFacade.getMonetizationPolicy.mockResolvedValueOnce(
      createMonetizationPolicy({ priorityCreditsEnabled: false }),
    );
    await expect(
      verifyUseCase.execute('user-1', {
        orderId: 'order_precreated_pack',
        paymentId: 'pay_precreated_pack',
        signature: 'sig_valid',
        itemId: 'pack-1',
        itemType: BillingItemType.CREDIT_PACK,
      }),
    ).rejects.toThrow(BILLING_ERROR_MESSAGES.PRIORITY_CREDITS_DISABLED);
    expect(creditAccountRepo.update).not.toHaveBeenCalled();

    // Idempotent repeat verification continues to succeed even when switches are disabled
    const existingTx = BillingTransaction.create({
      id: 'tx-already-verified',
      userId: 'user-1',
      type: BillingTransactionType.SUBSCRIPTION_PURCHASE,
      status: TransactionStatus.COMPLETED,
      amount: { amount: 499, currency: Currency.INR },
      creditsDelta: 0,
      description: 'Completed order',
      referenceId: 'sub-existing',
      gatewayPaymentId: 'pay_repeat',
    });
    txRepo.findByGatewayPaymentId.mockResolvedValueOnce(existingTx);
    monetizationFacade.getMonetizationPolicy.mockResolvedValue(
      createMonetizationPolicy({ subscriptionsEnabled: false, allowSubscriptionPurchases: false }),
    );

    const repeatResult = await verifyUseCase.execute('user-1', {
      orderId: 'order_repeat',
      paymentId: 'pay_repeat',
      signature: 'sig_valid',
      itemId: monthlyPlan.id,
      itemType: BillingItemType.PLAN,
    });
    expect(repeatResult).toMatchObject({
      success: true,
      referenceId: 'sub-existing',
      transactionId: 'tx-already-verified',
      message: PAYMENT_MESSAGES.PAYMENT_ALREADY_VERIFIED,
    });
  });
});
