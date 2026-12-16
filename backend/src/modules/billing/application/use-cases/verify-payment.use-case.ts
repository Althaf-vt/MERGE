import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import {
  LUMEN_PREREQ_EVENTS,
  SubscriptionActivatedDomainEvent,
} from '../../../../shared/domain/events/lumen-prereq-events.contract';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { BILLING_ERROR_MESSAGES } from '../../domain/constants/billing-error-messages.constants';
import { BILLING_ID_PREFIXES, generateBillingId, PAYMENT_MESSAGES } from '../../domain/constants/billing.constants';
import { BillingTransaction } from '../../domain/entities/billing-transaction.entity';
import { CreditAccount } from '../../domain/entities/credit-account.entity';
import { UserSubscription } from '../../domain/entities/user-subscription.entity';
import { BillingItemType, SubscriptionStatus } from '../../domain/enums/billing.enums';
import {
  BILLING_TRANSACTION_REPOSITORY,
  IBillingTransactionRepository,
} from '../../domain/interfaces/billing-transaction-repository.interface';
import {
  CREDIT_ACCOUNT_REPOSITORY,
  ICreditAccountRepository,
} from '../../domain/interfaces/credit-account-repository.interface';
import {
  CREDIT_PACK_REPOSITORY,
  ICreditPackRepository,
} from '../../domain/interfaces/credit-pack-repository.interface';
import {
  ISubscriptionPlanRepository,
  SUBSCRIPTION_PLAN_REPOSITORY,
} from '../../domain/interfaces/subscription-plan-repository.interface';
import {
  IUserSubscriptionRepository,
  USER_SUBSCRIPTION_REPOSITORY,
} from '../../domain/interfaces/user-subscription-repository.interface';
import { MoneyVO } from '../../domain/value-objects/money.vo';
import { MONETIZATION_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IMonetizationSettingsFacade } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import { PaymentVerificationResponseDto } from '../dtos/payment-verification-response.dto';
import { VerifyPaymentDto } from '../dtos/verify-payment.dto';
import { IPaymentGateway, PAYMENT_GATEWAY } from '../interfaces/payment-gateway.interface';
import { IVerifyPaymentUseCase } from '../interfaces/payment.use-cases.interface';
import { assertCheckoutAllowedForItemType } from '../utils/monetization-policy.util';

@Injectable()
export class VerifyPaymentUseCase implements IVerifyPaymentUseCase {
  private readonly _logger = new Logger(VerifyPaymentUseCase.name);

  constructor(
    @Inject(PAYMENT_GATEWAY) private readonly _paymentGateway: IPaymentGateway,
    @Inject(SUBSCRIPTION_PLAN_REPOSITORY) private readonly _subscriptionPlanRepository: ISubscriptionPlanRepository,
    @Inject(CREDIT_PACK_REPOSITORY) private readonly _creditPackRepository: ICreditPackRepository,
    @Inject(USER_SUBSCRIPTION_REPOSITORY) private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
    @Inject(CREDIT_ACCOUNT_REPOSITORY) private readonly _creditAccountRepository: ICreditAccountRepository,
    @Inject(BILLING_TRANSACTION_REPOSITORY)
    private readonly _billingTransactionRepository: IBillingTransactionRepository,
    @Inject(DOMAIN_EVENT_PUBLISHER) private readonly _eventPublisher: IDomainEventPublisher,
    @Inject(MONETIZATION_SETTINGS_FACADE)
    private readonly _monetizationSettingsFacade: IMonetizationSettingsFacade,
  ) {}

  async execute(userId: string, dto: VerifyPaymentDto): Promise<PaymentVerificationResponseDto> {
    if (!userId || userId.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.USER_ID_REQUIRED);
    }

    if (!dto.orderId || dto.orderId.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.ORDER_ID_REQUIRED);
    }

    if (!dto.paymentId || dto.paymentId.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PAYMENT_ID_REQUIRED);
    }

    if (!dto.signature || dto.signature.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.SIGNATURE_REQUIRED);
    }

    // Idempotency check: prevent duplicate credit top-ups or period extensions
    const existingTx = await this._billingTransactionRepository.findByGatewayPaymentId(dto.paymentId.trim());
    if (existingTx) {
      return {
        success: true,
        referenceId: existingTx.referenceId ?? '',
        transactionId: existingTx.id,
        itemType: dto.itemType,
        message: PAYMENT_MESSAGES.PAYMENT_ALREADY_VERIFIED,
      };
    }

    // Cryptographic HMAC signature verification
    const isValid = this._paymentGateway.verifyPaymentSignature({
      orderId: dto.orderId.trim(),
      paymentId: dto.paymentId.trim(),
      signature: dto.signature.trim(),
    });

    if (!isValid) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.INVALID_PAYMENT_SIGNATURE);
    }

    const monetizationPolicy = await this._monetizationSettingsFacade.getMonetizationPolicy();
    try {
      assertCheckoutAllowedForItemType(dto.itemType, monetizationPolicy);
    } catch (error: unknown) {
      this._logger.warn(
        `Denied first-time payment fulfillment for order ${dto.orderId.trim()} (payment ${dto.paymentId.trim()}, user ${userId.trim()}, itemType ${dto.itemType}); manual gateway reconciliation may be required.`,
      );
      throw error;
    }

    const now = new Date();
    const environment = this._paymentGateway.environment;
    let referenceId = '';
    let transactionId = '';

    if (dto.itemType === BillingItemType.PLAN) {
      const plan = await this._subscriptionPlanRepository.findById(dto.itemId.trim());
      if (!plan) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_NOT_FOUND);
      }

      const pendingTx = await this._billingTransactionRepository.findByGatewayOrderId(dto.orderId.trim());
      if (pendingTx) {
        if (pendingTx.userId !== userId.trim() || (pendingTx.referenceId && pendingTx.referenceId !== plan.id)) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PAYMENT_ORDER_MISMATCH);
        }
      }

      const isUpgradeOrder = Boolean(pendingTx?.metadata?.isUpgrade);
      const fallbackPrice = plan.calculateEffectivePrice(now);

      if (isUpgradeOrder && pendingTx) {
        const sourceSubId = String(pendingTx.metadata?.sourceSubscriptionId ?? '');
        const oldSub = sourceSubId
          ? await this._userSubscriptionRepository.findById(sourceSubId)
          : await this._userSubscriptionRepository.findActiveByUserId(userId.trim());

        if (oldSub?.status === SubscriptionStatus.UPGRADED) {
          throw new DomainException(ErrorCode.CONFLICT, BILLING_ERROR_MESSAGES.SUBSCRIPTION_ALREADY_UPGRADED);
        }

        if (!oldSub || !oldSub.isActive(now)) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            BILLING_ERROR_MESSAGES.SUBSCRIPTION_EXPIRED_FOR_PRORATION,
          );
        }

        const payableAmount = MoneyVO.create({
          amount: Number(pendingTx.metadata?.payableAmount ?? fallbackPrice.amount),
          currency: plan.price.currency,
        });
        const targetEffectiveValue = MoneyVO.create({
          amount: Number(pendingTx.metadata?.targetPlanEffectiveAmount ?? fallbackPrice.amount),
          currency: plan.price.currency,
        });
        const unusedCredit = MoneyVO.create({
          amount: Number(pendingTx.metadata?.unusedCreditAmount ?? 0),
          currency: plan.price.currency,
        });

        const newSubId = generateBillingId(BILLING_ID_PREFIXES.SUBSCRIPTION);
        oldSub.markUpgraded(newSubId, now);

        const upgradedOldSub = await this._userSubscriptionRepository.markAsUpgradedAtomically(oldSub);
        if (!upgradedOldSub) {
          throw new DomainException(ErrorCode.CONFLICT, BILLING_ERROR_MESSAGES.SUBSCRIPTION_ALREADY_UPGRADED);
        }

        const newSub = UserSubscription.subscribe({
          id: newSubId,
          userId: userId.trim(),
          planId: plan.id,
          periodStart: now,
          periodEnd: plan.billingPeriodVO.calculatePeriodEnd(now),
          autoRenew: true,
          paymentMethodRef: dto.paymentId.trim(),
          entitlements: plan.entitlements,
          effectiveValue: targetEffectiveValue.toJSON(),
          amountPaid: payableAmount.toJSON(),
          prorationCreditApplied: unusedCredit.toJSON(),
          previousSubscriptionId: oldSub.id,
        });

        await this._userSubscriptionRepository.create(newSub);
        pendingTx.markCompleted(dto.paymentId.trim(), pendingTx.receiptNumber ?? dto.orderId.trim(), plan.id, {
          newSubscriptionId: newSubId,
        });
        await this._billingTransactionRepository.update(pendingTx);

        referenceId = newSubId;
        transactionId = pendingTx.id;
      } else {
        const activeSub = await this._userSubscriptionRepository.findActiveByUserId(userId.trim());
        let subId: string;

        if (activeSub && activeSub.isActive(now)) {
          if (activeSub.planId === plan.id) {
            const newEnd = plan.billingPeriodVO.calculatePeriodEnd(activeSub.currentPeriodEnd);
            activeSub.renewPeriod({
              newPeriodEnd: newEnd,
              paymentMethodRef: dto.paymentId.trim(),
              effectiveValue: fallbackPrice.toJSON(),
              amountPaid: fallbackPrice.toJSON(),
            });
            await this._userSubscriptionRepository.update(activeSub);
            subId = activeSub.id;
          } else {
            const newSubId = generateBillingId(BILLING_ID_PREFIXES.SUBSCRIPTION);
            activeSub.markUpgraded(newSubId, now);
            const upgradedOldSub = await this._userSubscriptionRepository.markAsUpgradedAtomically(activeSub);
            if (!upgradedOldSub) {
              throw new DomainException(ErrorCode.CONFLICT, BILLING_ERROR_MESSAGES.SUBSCRIPTION_ALREADY_UPGRADED);
            }
            const newSub = UserSubscription.subscribe({
              id: newSubId,
              userId: userId.trim(),
              planId: plan.id,
              periodStart: now,
              periodEnd: plan.billingPeriodVO.calculatePeriodEnd(now),
              autoRenew: true,
              paymentMethodRef: dto.paymentId.trim(),
              entitlements: plan.entitlements,
              effectiveValue: fallbackPrice.toJSON(),
              amountPaid: fallbackPrice.toJSON(),
              previousSubscriptionId: activeSub.id,
            });
            await this._userSubscriptionRepository.create(newSub);
            subId = newSub.id;
          }
        } else {
          const periodEnd = plan.billingPeriodVO.calculatePeriodEnd(now);
          const newSub = UserSubscription.subscribe({
            id: generateBillingId(BILLING_ID_PREFIXES.SUBSCRIPTION),
            userId: userId.trim(),
            planId: plan.id,
            periodStart: now,
            periodEnd,
            autoRenew: true,
            paymentMethodRef: dto.paymentId.trim(),
            entitlements: plan.entitlements,
            effectiveValue: fallbackPrice.toJSON(),
            amountPaid: fallbackPrice.toJSON(),
          });
          await this._userSubscriptionRepository.create(newSub);
          subId = newSub.id;
        }

        if (pendingTx) {
          pendingTx.markCompleted(dto.paymentId.trim(), pendingTx.receiptNumber ?? dto.orderId.trim());
          await this._billingTransactionRepository.update(pendingTx);
          transactionId = pendingTx.id;
        } else {
          const transaction = BillingTransaction.createSubscriptionPurchase({
            id: generateBillingId(BILLING_ID_PREFIXES.TRANSACTION),
            userId: userId.trim(),
            planId: plan.id,
            planName: plan.name,
            price: fallbackPrice,
            gatewayOrderId: dto.orderId.trim(),
            gatewayPaymentId: dto.paymentId.trim(),
            receiptNumber: dto.orderId.trim(),
            environment,
          });
          await this._billingTransactionRepository.create(transaction);
          transactionId = transaction.id;
        }

        referenceId = subId;
      }

      const event: SubscriptionActivatedDomainEvent = {
        eventName: LUMEN_PREREQ_EVENTS.SUBSCRIPTION_ACTIVATED,
        occuredOn: new Date(),
        userId: userId.trim(),
        subscriptionId: referenceId,
        planId: plan.id,
        entitlements: [...plan.entitlements],
      };

      try {
        await this._eventPublisher.publish(event);
      } catch (error: unknown) {
        this._logger.warn(
          BILLING_ERROR_MESSAGES.SUBSCRIPTION_ACTIVATED_EVENT_PUBLISH_FAILED(userId.trim()),
          error instanceof Error ? error.stack : String(error),
        );
      }
    } else if (dto.itemType === BillingItemType.CREDIT_PACK) {
      const pack = await this._creditPackRepository.findById(dto.itemId.trim());
      if (!pack) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.CREDIT_PACK_NOT_FOUND);
      }

      let creditAccount = await this._creditAccountRepository.findByUserId(userId.trim());
      if (!creditAccount) {
        creditAccount = CreditAccount.initialize(
          generateBillingId(BILLING_ID_PREFIXES.CREDIT_ACCOUNT),
          userId.trim(),
          0,
        );
        await this._creditAccountRepository.create(creditAccount);
      }

      creditAccount.credit({
        amount: pack.creditsCount,
        reason: pack.name,
        referenceId: pack.id,
      });
      await this._creditAccountRepository.update(creditAccount);

      const effectivePrice = pack.calculateEffectivePrice(now);
      const transaction = BillingTransaction.createCreditPurchase({
        id: generateBillingId(BILLING_ID_PREFIXES.TRANSACTION),
        userId: userId.trim(),
        packId: pack.id,
        packName: pack.name,
        creditsCount: pack.creditsCount,
        price: effectivePrice,
        gatewayOrderId: dto.orderId.trim(),
        gatewayPaymentId: dto.paymentId.trim(),
        receiptNumber: dto.orderId.trim(),
        environment,
      });

      await this._billingTransactionRepository.create(transaction);
      referenceId = creditAccount.id;
      transactionId = transaction.id;
    } else {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.ITEM_TYPE_REQUIRED);
    }

    return {
      success: true,
      referenceId,
      transactionId,
      itemType: dto.itemType,
      message: PAYMENT_MESSAGES.PAYMENT_VERIFIED,
    };
  }
}
