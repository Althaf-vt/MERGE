import { Inject, Injectable } from '@nestjs/common';
import { MONETIZATION_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IMonetizationSettingsFacade } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import {
  CREDIT_ACCOUNT_REPOSITORY,
  ICreditAccountRepository,
} from '../../domain/interfaces/credit-account-repository.interface';
import { IHasEnoughPriorityCreditsUseCase } from '../interfaces/credit.use-cases.interface';
import { resolvePriorityIntroCreditCost } from '../utils/monetization-policy.util';

@Injectable()
export class HasEnoughPriorityCreditsUseCase implements IHasEnoughPriorityCreditsUseCase {
  constructor(
    @Inject(CREDIT_ACCOUNT_REPOSITORY) private readonly _creditAccountRepository: ICreditAccountRepository,
    @Inject(MONETIZATION_SETTINGS_FACADE) private readonly _monetizationSettingsFacade: IMonetizationSettingsFacade,
  ) {}

  async execute(userId: string, amount?: number): Promise<boolean> {
    if (!userId || userId.trim().length === 0) {
      return false;
    }

    const monetizationPolicy = await this._monetizationSettingsFacade.getMonetizationPolicy();
    if (!monetizationPolicy.priorityCreditsEnabled) {
      return false;
    }

    const requiredAmount = amount ?? resolvePriorityIntroCreditCost(monetizationPolicy);
    const account = await this._creditAccountRepository.findByUserId(userId.trim());
    return account ? account.hasSufficientBalance(requiredAmount) : false;
  }
}
