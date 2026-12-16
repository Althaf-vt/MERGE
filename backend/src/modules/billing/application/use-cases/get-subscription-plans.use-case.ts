import { Inject, Injectable } from '@nestjs/common';
import { MONETIZATION_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IMonetizationSettingsFacade } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import {
  ISubscriptionPlanRepository,
  SUBSCRIPTION_PLAN_REPOSITORY,
} from '../../domain/interfaces/subscription-plan-repository.interface';
import { SubscriptionPlanResponseDto } from '../dtos/subscription-plan-response.dto';
import { IGetSubscriptionPlansUseCase } from '../interfaces/subscription-plan.use-cases.interface';
import { SubscriptionPlanDtoMapper } from '../mappers/subscription-plan-dto.mapper';

@Injectable()
export class GetSubscriptionPlansUseCase implements IGetSubscriptionPlansUseCase {
  constructor(
    @Inject(SUBSCRIPTION_PLAN_REPOSITORY) private readonly _subscriptionPlanRepository: ISubscriptionPlanRepository,
    @Inject(MONETIZATION_SETTINGS_FACADE) private readonly _monetizationSettingsFacade: IMonetizationSettingsFacade,
  ) {}

  async execute(includeInactive: boolean = false): Promise<SubscriptionPlanResponseDto[]> {
    if (!includeInactive) {
      const monetizationPolicy = await this._monetizationSettingsFacade.getMonetizationPolicy();
      if (!monetizationPolicy.subscriptionsEnabled) {
        return [];
      }
    }

    const plans = includeInactive
      ? await this._subscriptionPlanRepository.findAll()
      : await this._subscriptionPlanRepository.findActive();

    return SubscriptionPlanDtoMapper.toDtoList(plans);
  }
}
