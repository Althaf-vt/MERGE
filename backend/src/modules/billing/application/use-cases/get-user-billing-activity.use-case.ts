import { Inject, Injectable } from '@nestjs/common';
import { BILLING_POLICY } from '../../domain/constants/billing.constants';
import {
  BILLING_TRANSACTION_REPOSITORY,
  IBillingTransactionRepository,
} from '../../domain/interfaces/billing-transaction-repository.interface';
import {
  CREDIT_ACCOUNT_REPOSITORY,
  ICreditAccountRepository,
} from '../../domain/interfaces/credit-account-repository.interface';
import {
  IUserSubscriptionRepository,
  USER_SUBSCRIPTION_REPOSITORY,
} from '../../domain/interfaces/user-subscription-repository.interface';
import { BillingUserActivityDto } from '../dtos/billing-user-activity.dto';
import { IGetUserBillingActivityUseCase } from '../interfaces/get-user-billing-activity.use-case.interface';
import { BillingTransactionDtoMapper } from '../mappers/billing-transaction-dto.mapper';
import { SubscriptionDtoMapper } from '../mappers/subscription-dto.mapper';

@Injectable()
export class GetUserBillingActivityUseCase implements IGetUserBillingActivityUseCase {
  constructor(
    @Inject(USER_SUBSCRIPTION_REPOSITORY)
    private readonly _subscriptionRepo: IUserSubscriptionRepository,
    @Inject(CREDIT_ACCOUNT_REPOSITORY)
    private readonly _creditAccountRepo: ICreditAccountRepository,
    @Inject(BILLING_TRANSACTION_REPOSITORY)
    private readonly _transactionRepo: IBillingTransactionRepository,
  ) {}

  async execute(
    userId: string,
    limit: number = BILLING_POLICY.PAGINATION.DEFAULT_LIMIT,
  ): Promise<BillingUserActivityDto> {
    const boundedLimit = Math.min(
      Math.max(BILLING_POLICY.PAGINATION.DEFAULT_PAGE, Math.floor(limit)),
      BILLING_POLICY.PAGINATION.MAX_LIMIT,
    );

    const [subscription, creditAccount, transactionResult] = await Promise.all([
      this._subscriptionRepo.findByUserId(userId),
      this._creditAccountRepo.findByUserId(userId),
      this._transactionRepo.findByUserId(userId, {
        page: BILLING_POLICY.PAGINATION.DEFAULT_PAGE,
        limit: boundedLimit,
      }),
    ]);

    return {
      subscription: subscription ? SubscriptionDtoMapper.toResponseDto(subscription) : null,
      creditBalance: creditAccount ? creditAccount.balance : BILLING_POLICY.ZERO_AMOUNT,
      transactions: BillingTransactionDtoMapper.toDtoList(transactionResult.items),
      totalTransactions: transactionResult.total,
    };
  }
}
