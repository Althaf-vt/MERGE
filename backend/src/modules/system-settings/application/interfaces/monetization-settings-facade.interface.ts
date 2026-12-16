import type { MonetizationSettingsProps } from '../../domain/interfaces/system-settings.types';

export const MONETIZATION_SETTINGS_FACADE = 'MONETIZATION_SETTINGS_FACADE';

export interface IMonetizationSettingsFacade {
  getMonetizationPolicy(): Promise<MonetizationSettingsProps>;
}
