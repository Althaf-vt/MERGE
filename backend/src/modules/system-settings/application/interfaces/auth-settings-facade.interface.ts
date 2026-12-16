import type { AuthSettingsProps } from '../../domain/interfaces/system-settings.types';

export const AUTH_SETTINGS_FACADE = 'AUTH_SETTINGS_FACADE';

export interface IAuthSettingsFacade {
  getAuthPolicy(): Promise<AuthSettingsProps>;
}
