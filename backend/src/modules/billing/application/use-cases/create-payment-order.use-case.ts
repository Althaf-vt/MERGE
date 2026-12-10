import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { BILLING_ERROR_MESSAGES } from '../../domain/constants/billing-error-messages.constants';
import { BILLING_ID_PREFIXES, generateBillingId, PRORATION_POLICY } from '../../domain/constants/billing.constants';
import { BillingTransaction } from '../../domain/entities/billing-transaction.entity';
import { BillingItemType, Currency } from '../../domain/enums/billing.enums';
import { BILLING_TRANSACTION_REPOSITORY, IBillingTransactionRepository } from '../../domain/interfaces/billing-transaction-repository.interface';
import { ICreditPackRepository, CREDIT_PACK_REPOSITORY } from '../../domain/interfaces/credit-pack-repository.interface';
import { ISubscriptionPlanRepository, SUBSCRIPTION_PLAN_REPOSITORY } from '../../domain/interfaces/subscription-plan-repository.interface';
import { IUserSubscriptionRepository, USER_SUBSCRIPTION_REPOSITORY } from '../../domain/interfaces/user-subscription-repository.interface';
import { SubscriptionProrationPolicy } from '../../domain/policies/subscription-proration.policy';
import { MoneyVO } from '../../domain/value-objects/money.vo';
import { CreatePaymentOrderDto } from '../dtos/create-payment-order.dto';
import { PaymentOrderResponseDto } from '../dtos/payment-order-response.dto';
import { IPaymentGateway, PAYMENT_GATEWAY } from '../interfaces/payment-gateway.interface';
import { ICreatePaymentOrderUseCase } from '../interfaces/payment.use-cases.interface';

@Injectable()
export class CreatePaymentOrderUseCase implements ICreatePaymentOrderUseCase {
    constructor(
        @Inject(PAYMENT_GATEWAY) private readonly _paymentGateway: IPaymentGateway,
        @Inject(SUBSCRIPTION_PLAN_REPOSITORY) private readonly _subscriptionPlanRepository: ISubscriptionPlanRepository,
        @Inject(CREDIT_PACK_REPOSITORY) private readonly _creditPackRepository: ICreditPackRepository,
        @Inject(USER_SUBSCRIPTION_REPOSITORY) private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
        @Inject(BILLING_TRANSACTION_REPOSITORY) private readonly _billingTransactionRepository: IBillingTransactionRepository,
    ) { }

    async execute(userId: string, dto: CreatePaymentOrderDto): Promise<PaymentOrderResponseDto> {
        if (!userId || userId.trim().length === 0) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.USER_ID_REQUIRED);
        }

        if (!dto.itemId || dto.itemId.trim().length === 0) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.ITEM_ID_REQUIRED);
        }

        let priceVO: MoneyVO;
        let itemName: string;
        let isUpgrade = false;
        let prorationCreditAmount: number | undefined;
        let originalPlanPrice: number | undefined;
        let pendingPlanTxParams: {
            planId: string;
            planName: string;
            fromPlanName?: string;
            metadata: Record<string, string | number | boolean>;
        } | null = null;

        if (dto.itemType === BillingItemType.PLAN) {
            const now = new Date();
            const plan = await this._subscriptionPlanRepository.findById(dto.itemId.trim());
            if (!plan) {
                throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_NOT_FOUND);
            }
            if (!plan.isActive) {
                throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_INACTIVE);
            }

            itemName = plan.name;
            const activeSub = await this._userSubscriptionRepository.findActiveByUserId(userId.trim());

            if (activeSub && activeSub.isActive(now)) {
                const currentPlan = await this._subscriptionPlanRepository.findById(activeSub.planId);
                if (!currentPlan) {
                    throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_NOT_FOUND);
                }

                const currentEffectiveValue =
                    activeSub.effectiveValue ??
                    (
                        await this._billingTransactionRepository.findLatestCompletedSubscriptionTransaction(
                            userId.trim(),
                            currentPlan.id,
                        )
                    )?.amount ??
                    currentPlan.price;

                const proration = SubscriptionProrationPolicy.calculate({
                    currentSubscription: activeSub,
                    currentPlan,
                    targetPlan: plan,
                    currentEffectiveValue,
                    atDate: now,
                });

                if (
                    proration.upgradeAmount.currency === Currency.INR &&
                    proration.upgradeAmount.amount < PRORATION_POLICY.MIN_PAYABLE_GATEWAY_AMOUNT_INR
                ) {
                    throw new DomainException(
                        ErrorCode.VALIDATION_FAILED,
                        BILLING_ERROR_MESSAGES.UPGRADE_AMOUNT_BELOW_GATEWAY_MIN,
                    );
                }

                isUpgrade = true;
                priceVO = proration.upgradeAmount;
                prorationCreditAmount = proration.unusedValue.amount;
                originalPlanPrice = proration.targetPlanPrice.amount;
                pendingPlanTxParams = {
                    planId: plan.id,
                    planName: plan.name,
                    fromPlanName: currentPlan.name,
                    metadata: {
                        isUpgrade: true,
                        sourceSubscriptionId: activeSub.id,
                        fromPlanId: currentPlan.id,
                        fromPlanName: currentPlan.name,
                        targetPlanId: plan.id,
                        targetPlanEffectiveAmount: proration.targetPlanPrice.amount,
                        unusedCreditAmount: proration.unusedValue.amount,
                        payableAmount: proration.upgradeAmount.amount,
                    },
                };
            } else {
                priceVO = plan.calculateEffectivePrice(now);
                pendingPlanTxParams = {
                    planId: plan.id,
                    planName: plan.name,
                    metadata: {
                        isUpgrade: false,
                        targetPlanId: plan.id,
                        targetPlanEffectiveAmount: priceVO.amount,
                        payableAmount: priceVO.amount,
                    },
                };
            }
        } else if (dto.itemType === BillingItemType.CREDIT_PACK) {
            const pack = await this._creditPackRepository.findById(dto.itemId.trim());
            if (!pack) {
                throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.CREDIT_PACK_NOT_FOUND);
            }
            if (!pack.isActive || !pack.isListed) {
                throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.CREDIT_PACK_UNLISTED);
            }
            priceVO = pack.calculateEffectivePrice();
            itemName = pack.name;
        } else {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.ITEM_TYPE_REQUIRED);
        }

        const receipt = generateBillingId(BILLING_ID_PREFIXES.TRANSACTION);

        const order = await this._paymentGateway.createOrder({
            amount: priceVO.amount,
            currency: priceVO.currency,
            receipt,
            notes: {
                userId: userId.trim(),
                itemId: dto.itemId.trim(),
                itemType: dto.itemType,
                promoCode: dto.promoCode ?? '',
            },
        });

        if (pendingPlanTxParams) {
            const pendingTx = BillingTransaction.createPendingPlanOrder({
                id: receipt,
                userId: userId.trim(),
                planId: pendingPlanTxParams.planId,
                planName: pendingPlanTxParams.planName,
                fromPlanName: pendingPlanTxParams.fromPlanName ?? null,
                isUpgrade,
                payableAmount: priceVO,
                gatewayOrderId: order.orderId,
                receiptNumber: receipt,
                environment: this._paymentGateway.environment,
                metadata: pendingPlanTxParams.metadata,
            });
            await this._billingTransactionRepository.create(pendingTx);
        }

        return {
            orderId: order.orderId,
            amount: order.amount,
            currency: order.currency,
            keyId: order.keyId,
            itemName,
            itemType: dto.itemType,
            receipt,
            isUpgrade,
            prorationCreditAmount,
            originalPlanPrice,
        };
    }
}
