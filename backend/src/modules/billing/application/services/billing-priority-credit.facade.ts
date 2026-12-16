import { Inject, Injectable } from '@nestjs/common';
import {
  DEDUCT_PRIORITY_CREDIT_USE_CASE,
  GET_USER_CREDIT_BALANCE_USE_CASE,
  HAS_ENOUGH_PRIORITY_CREDITS_USE_CASE,
  IDeductPriorityCreditUseCase,
  IGetUserCreditBalanceUseCase,
  IHasEnoughPriorityCreditsUseCase,
} from '../interfaces/credit.use-cases.interface';
import { IBillingPriorityCreditFacade } from '../interfaces/billing-facades.interface';

@Injectable()
export class BillingPriorityCreditFacade implements IBillingPriorityCreditFacade {
  constructor(
    @Inject(DEDUCT_PRIORITY_CREDIT_USE_CASE)
    private readonly _deductPriorityCreditUseCase: IDeductPriorityCreditUseCase,
    @Inject(HAS_ENOUGH_PRIORITY_CREDITS_USE_CASE)
    private readonly _hasEnoughPriorityCreditsUseCase: IHasEnoughPriorityCreditsUseCase,
    @Inject(GET_USER_CREDIT_BALANCE_USE_CASE)
    private readonly _getUserCreditBalanceUseCase: IGetUserCreditBalanceUseCase,
  ) {}

  async deductPriorityCredit(userId: string, reason?: string, referenceId?: string): Promise<void> {
    await this._deductPriorityCreditUseCase.execute(userId, reason, referenceId);
  }

  async hasEnoughCredits(userId: string, amount?: number): Promise<boolean> {
    return this._hasEnoughPriorityCreditsUseCase.execute(userId, amount);
  }

  async getCreditBalance(userId: string): Promise<number> {
    const balanceDto = await this._getUserCreditBalanceUseCase.execute(userId);
    return balanceDto.balance;
  }
}
