import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { BILLING_ERROR_MESSAGES } from '../../domain/constants/billing-error-messages.constants';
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
import { SubscriptionProrationPolicy } from '../../domain/policies/subscription-proration.policy';
import { UpgradePreviewResponseDto } from '../dtos/upgrade-preview.dto';
import { IPreviewSubscriptionUpgradeUseCase } from '../interfaces/subscription-lifecycle.use-cases.interface';
import { UpgradePreviewDtoMapper } from '../mappers/upgrade-preview-dto.mapper';

@Injectable()
export class PreviewSubscriptionUpgradeUseCase implements IPreviewSubscriptionUpgradeUseCase {
  constructor(
    @Inject(USER_SUBSCRIPTION_REPOSITORY)
    private readonly _userSubscriptionRepository: IUserSubscriptionRepository,
    @Inject(SUBSCRIPTION_PLAN_REPOSITORY)
    private readonly _subscriptionPlanRepository: ISubscriptionPlanRepository,
    @Inject(BILLING_TRANSACTION_REPOSITORY)
    private readonly _billingTransactionRepository: IBillingTransactionRepository,
  ) {}

  async execute(userId: string, targetPlanId: string): Promise<UpgradePreviewResponseDto> {
    if (!userId || userId.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.USER_ID_REQUIRED);
    }

    if (!targetPlanId || targetPlanId.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_ID_REQUIRED);
    }

    const now = new Date();
    const targetPlan = await this._subscriptionPlanRepository.findById(targetPlanId.trim());
    if (!targetPlan) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_NOT_FOUND);
    }
    if (!targetPlan.isActive) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_INACTIVE);
    }

    const activeSub = await this._userSubscriptionRepository.findActiveByUserId(userId.trim());
    if (!activeSub || !activeSub.isActive(now)) {
      return UpgradePreviewDtoMapper.toIneligibleResponse({
        reason: BILLING_ERROR_MESSAGES.SUBSCRIPTION_EXPIRED_FOR_PRORATION,
        currentPlan: null,
        targetPlan,
        atDate: now,
      });
    }

    const currentPlan = await this._subscriptionPlanRepository.findById(activeSub.planId);
    if (!currentPlan) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, BILLING_ERROR_MESSAGES.PLAN_NOT_FOUND);
    }

    if (currentPlan.id === targetPlan.id || targetPlan.billingPeriodVO.equals(currentPlan.billingPeriodVO)) {
      return UpgradePreviewDtoMapper.toIneligibleResponse({
        reason: BILLING_ERROR_MESSAGES.SAME_PLAN_UPGRADE_NOT_ALLOWED,
        currentPlan,
        targetPlan,
        atDate: now,
      });
    }

    if (targetPlan.billingPeriodVO.isSameOrLowerThan(currentPlan.billingPeriodVO)) {
      return UpgradePreviewDtoMapper.toIneligibleResponse({
        reason: BILLING_ERROR_MESSAGES.DOWNGRADE_NOT_ALLOWED,
        currentPlan,
        targetPlan,
        atDate: now,
      });
    }

    const currentEffectiveValue =
      activeSub.effectiveValue ??
      (
        await this._billingTransactionRepository.findLatestCompletedSubscriptionTransaction(
          activeSub.userId,
          currentPlan.id,
        )
      )?.amount ??
      currentPlan.price;

    const proration = SubscriptionProrationPolicy.calculate({
      currentSubscription: activeSub,
      currentPlan,
      targetPlan,
      currentEffectiveValue,
      atDate: now,
    });

    return UpgradePreviewDtoMapper.toEligibleResponse({
      currentPlan,
      targetPlan,
      proration,
    });
  }
}
