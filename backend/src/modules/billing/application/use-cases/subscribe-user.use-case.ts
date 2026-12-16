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
import { BILLING_ID_PREFIXES, generateBillingId } from '../../domain/constants/billing.constants';
import { BillingTransaction } from '../../domain/entities/billing-transaction.entity';
import { UserSubscription } from '../../domain/entities/user-subscription.entity';
import { PaymentEnvironment } from '../../domain/enums/billing.enums';
import {
  BILLING_TRANSACTION_REPOSITORY,
  IBillingTransactionRepository,
} from '../../domain/interfaces/billing-transaction-repository.interface';
import {
  ISubscriptionPlanRepository,
  SUBSCRIPTION_PLAN_REPOSITORY,
} from '../../domain/interfaces/subscription-plan-repository.interface';
import {
  IUserSubscriptionRepository,
  USER_SUBSCRIPTION_REPOSITORY,
} from '../../domain/interfaces/user-subscription-repository.interface';
import { PlanBillingPeriod } from '../../domain/value-objects/plan-billing-period.vo';
import { MONETIZATION_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IMonetizationSettingsFacade } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import { SubscribePlanDto } from '../dtos/subscribe-plan.dto';
import { UserSubscriptionResponseDto } from '../dtos/user-subscription-response.dto';
import { ISubscribeUserUseCase } from '../interfaces/subscription-lifecycle.use-cases.interface';
import { SubscriptionDtoMapper } from '../mappers/subscription-dto.mapper';
import { assertSubscriptionPurchaseAllowed } from '../utils/monetization-policy.util';

@Injectable()
export class SubscribeUserUseCase implements ISubscribeUserUseCase {
  private readonly _logger = new Logger(SubscribeUserUseCase.name);

  constructor(
    @Inject(USER_SUBSCRIPTION_REPOSITORY) private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
    @Inject(SUBSCRIPTION_PLAN_REPOSITORY) private readonly _subscriptionPlanRepository: ISubscriptionPlanRepository,
    @Inject(BILLING_TRANSACTION_REPOSITORY)
    private readonly _billingTransactionRepository: IBillingTransactionRepository,
    @Inject(DOMAIN_EVENT_PUBLISHER) private readonly _eventPublisher: IDomainEventPublisher,
    @Inject(MONETIZATION_SETTINGS_FACADE)
    private readonly _monetizationSettingsFacade: IMonetizationSettingsFacade,
  ) {}

  async execute(userId: string, dto: SubscribePlanDto): Promise<UserSubscriptionResponseDto> {
    if (!userId || userId.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.USER_ID_REQUIRED);
    }

    if (!dto.planId || dto.planId.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_ID_REQUIRED);
    }

    const monetizationPolicy = await this._monetizationSettingsFacade.getMonetizationPolicy();
    assertSubscriptionPurchaseAllowed(monetizationPolicy);

    const now = new Date();
    const plan = await this._subscriptionPlanRepository.findById(dto.planId.trim());
    if (!plan) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_NOT_FOUND);
    }

    if (!plan.isActive) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_INACTIVE);
    }

    const activeSub = await this._userSubscriptionRepository.findActiveByUserId(userId.trim());
    if (activeSub && activeSub.isActive(now)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.SUBSCRIPTION_ALREADY_ACTIVE);
    }

    const periodEnd = PlanBillingPeriod.create(plan.billingPeriod).calculatePeriodEnd(now);
    const effectivePrice = plan.calculateEffectivePrice(now);

    const subscription = UserSubscription.subscribe({
      id: generateBillingId(BILLING_ID_PREFIXES.SUBSCRIPTION),
      userId: userId.trim(),
      planId: plan.id,
      periodStart: now,
      periodEnd,
      autoRenew: dto.autoRenew ?? true,
      paymentMethodRef: dto.paymentMethodRef?.trim(),
      entitlements: plan.entitlements,
      effectiveValue: effectivePrice.toJSON(),
      amountPaid: effectivePrice.toJSON(),
    });

    const transaction = BillingTransaction.createSubscriptionPurchase({
      id: generateBillingId(BILLING_ID_PREFIXES.TRANSACTION),
      userId: userId.trim(),
      planId: plan.id,
      planName: plan.name,
      price: effectivePrice,
      gatewayPaymentId: dto.paymentMethodRef?.trim() ?? null,
      environment: PaymentEnvironment.TEST,
    });

    const [savedSubscription] = await Promise.all([
      this._userSubscriptionRepository.create(subscription),
      this._billingTransactionRepository.create(transaction),
    ]);

    const event: SubscriptionActivatedDomainEvent = {
      eventName: LUMEN_PREREQ_EVENTS.SUBSCRIPTION_ACTIVATED,
      occuredOn: new Date(),
      userId: savedSubscription.userId,
      subscriptionId: savedSubscription.id,
      planId: savedSubscription.planId,
      entitlements: [...savedSubscription.entitlements],
    };

    try {
      await this._eventPublisher.publish(event);
    } catch (error: unknown) {
      this._logger.warn(
        BILLING_ERROR_MESSAGES.SUBSCRIPTION_ACTIVATED_EVENT_PUBLISH_FAILED(savedSubscription.userId),
        error instanceof Error ? error.stack : String(error),
      );
    }

    return SubscriptionDtoMapper.toResponseDto(savedSubscription);
  }
}
