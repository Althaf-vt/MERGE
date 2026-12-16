export const MONETIZATION_SETTINGS_FACADE = 'MONETIZATION_SETTINGS_FACADE';

export interface MonetizationPolicyDto {
  subscriptionsEnabled: boolean;
  priorityCreditsEnabled: boolean;
  priorityIntroCreditCost: number;
  allowSubscriptionPurchases: boolean;
  allowCreditPurchases: boolean;
}

export interface IMonetizationSettingsFacade {
  getMonetizationPolicy(): Promise<MonetizationPolicyDto>;
}
