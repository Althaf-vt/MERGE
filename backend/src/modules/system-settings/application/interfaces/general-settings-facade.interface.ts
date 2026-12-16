import type { GeneralSettingsProps } from '../../domain/interfaces/system-settings.types';

export const GENERAL_SETTINGS_FACADE = 'GENERAL_SETTINGS_FACADE';

export interface IGeneralSettingsFacade {
  getGeneralPolicy(): Promise<GeneralSettingsProps>;
}
