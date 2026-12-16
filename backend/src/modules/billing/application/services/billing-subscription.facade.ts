import { Inject, Injectable } from '@nestjs/common';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';
import { MONETIZATION_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IMonetizationSettingsFacade } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import { UserSubscriptionResponseDto } from '../dtos/user-subscription-response.dto';
import { IBillingSubscriptionFacade } from '../interfaces/billing-facades.interface';
import {
  GET_USER_SUBSCRIPTION_USE_CASE,
  IGetUserSubscriptionUseCase,
} from '../interfaces/subscription-lifecycle.use-cases.interface';

@Injectable()
export class BillingSubscriptionFacade implements IBillingSubscriptionFacade {
  constructor(
    @Inject(GET_USER_SUBSCRIPTION_USE_CASE) private readonly _getUserSubscriptionUseCase: IGetUserSubscriptionUseCase,
    @Inject(MONETIZATION_SETTINGS_FACADE) private readonly _monetizationSettingsFacade: IMonetizationSettingsFacade,
  ) {}

  async hasActiveSubscription(userId: string): Promise<boolean> {
    const subscription = await this._getActiveSubscription(userId);
    return subscription !== null;
  }

  async getEntitlements(userId: string): Promise<SubscriptionEntitlement[]> {
    if (!(await this._areSubscriptionsEnabled())) {
      return [];
    }

    const subscription = await this._getActiveSubscription(userId);
    return subscription?.entitlements ?? [];
  }

  async hasEntitlement(userId: string, entitlement: SubscriptionEntitlement): Promise<boolean> {
    if (!entitlement) return false;

    const entitlements = await this.getEntitlements(userId);
    return entitlements.includes(entitlement);
  }

  async canStartSession(userId: string): Promise<boolean> {
    return this.hasEntitlement(userId, SubscriptionEntitlement.SCENE_PARTNER_ACCESS);
  }

  async getActiveSubscriptionDetails(userId: string): Promise<UserSubscriptionResponseDto | null> {
    return this._getActiveSubscription(userId);
  }

  private async _areSubscriptionsEnabled(): Promise<boolean> {
    const monetizationPolicy = await this._monetizationSettingsFacade.getMonetizationPolicy();
    return monetizationPolicy.subscriptionsEnabled;
  }

  private async _getActiveSubscription(userId: string): Promise<UserSubscriptionResponseDto | null> {
    if (!userId || userId.trim().length === 0) {
      return null;
    }

    const subscription = await this._getUserSubscriptionUseCase.execute(userId.trim());
    if (!subscription || !subscription.isActive) {
      return null;
    }

    return subscription;
  }
}
