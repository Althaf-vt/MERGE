import { SystemSettingsSnapshot } from '../../domain/interfaces/system-settings.types';

export const SYSTEM_SETTINGS_CACHE_SERVICE = 'SYSTEM_SETTINGS_CACHE_SERVICE';

export interface ISystemSettingsCacheService {
  getSnapshot(): Promise<SystemSettingsSnapshot | null>;
  setSnapshot(snapshot: SystemSettingsSnapshot): Promise<void>;
  invalidate(): Promise<void>;
}
