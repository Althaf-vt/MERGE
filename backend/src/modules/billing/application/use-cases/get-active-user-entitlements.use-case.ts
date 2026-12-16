import { Inject, Injectable } from '@nestjs/common';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';
import { MONETIZATION_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IMonetizationSettingsFacade } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import {
  GET_USER_SUBSCRIPTION_USE_CASE,
  IGetActiveUserEntitlementsUseCase,
  IGetUserSubscriptionUseCase,
} from '../interfaces/subscription-lifecycle.use-cases.interface';

@Injectable()
export class GetActiveUserEntitlementsUseCase implements IGetActiveUserEntitlementsUseCase {
  constructor(
    @Inject(GET_USER_SUBSCRIPTION_USE_CASE) private readonly _getUserSubscriptionUseCase: IGetUserSubscriptionUseCase,
    @Inject(MONETIZATION_SETTINGS_FACADE) private readonly _monetizationSettingsFacade: IMonetizationSettingsFacade,
  ) {}

  async execute(userId: string): Promise<SubscriptionEntitlement[]> {
    if (!userId || userId.trim().length === 0) {
      return [];
    }

    const monetizationPolicy = await this._monetizationSettingsFacade.getMonetizationPolicy();
    if (!monetizationPolicy.subscriptionsEnabled) {
      return [];
    }

    const subscription = await this._getUserSubscriptionUseCase.execute(userId.trim());
    if (!subscription || !subscription.isActive) {
      return [];
    }

    return subscription.entitlements;
  }
}
