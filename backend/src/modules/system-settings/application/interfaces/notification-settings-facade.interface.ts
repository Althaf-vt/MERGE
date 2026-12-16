import type {
  NotificationSettingsProps,
  NotificationTemplateRecord,
} from '../../domain/interfaces/system-settings.types';

export const NOTIFICATION_SETTINGS_FACADE = 'NOTIFICATION_SETTINGS_FACADE';

export interface INotificationSettingsFacade {
  getNotificationPolicy(): Promise<NotificationSettingsProps>;
  getTemplateByKey(key: string): Promise<NotificationTemplateRecord | null>;
}
