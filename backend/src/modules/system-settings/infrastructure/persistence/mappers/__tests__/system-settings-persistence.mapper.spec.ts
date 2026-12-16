import {
  CORE_NOTIFICATION_TEMPLATE_METADATA,
  DEFAULT_SYSTEM_SETTINGS,
  NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
  SYSTEM_SETTINGS_KEY,
} from '../../../../domain/constants/system-settings.constants';
import { SystemSettingsPersistenceRecord } from '../../system-settings.schema';
import { SystemSettingsPersistenceMapper } from '../system-settings-persistence.mapper';

describe('SystemSettingsPersistenceMapper', () => {
  it('hydrates legacy numeric version 5 to revision 5 and SemVer 1.0.4 while preserving legacy copy', () => {
    const raw: SystemSettingsPersistenceRecord = {
      _id: '507f1f77bcf86cd799439011',
      settingsKey: SYSTEM_SETTINGS_KEY,
      version: 5,
      notifications: {
        ...DEFAULT_SYSTEM_SETTINGS.notifications,
        templates: {
          ...DEFAULT_SYSTEM_SETTINGS.notifications.templates,
          lumenMatchAlert: {
            subject: 'Custom Legacy Match Subject',
            body: 'Custom Legacy Match Body',
          },
        },
      },
    };

    const aggregate = SystemSettingsPersistenceMapper.toDomain(raw);

    expect(aggregate.revision).toBe(5);
    expect(aggregate.version).toBe('1.0.4');
    expect(aggregate.notifications.templates.lumenMatchAlert).toEqual({
      subject: 'Custom Legacy Match Subject',
      body: 'Custom Legacy Match Body',
    });
  });

  it('converts a partial legacy map to enabled core records with stable IDs and deterministic fallback timestamp', () => {
    const partialMap = {
      lumenMatchAlert: {
        subject: 'Stored Subject',
        body: 'Stored Body',
      },
    };

    const first = SystemSettingsPersistenceMapper.normalizeNotificationTemplates(partialMap);
    const second = SystemSettingsPersistenceMapper.normalizeNotificationTemplates(partialMap);

    expect(first.needsMigration).toBe(true);
    expect(first.templates).toHaveLength(CORE_NOTIFICATION_TEMPLATE_METADATA.length);
    expect(first.templates[0]).toEqual({
      id: 'core-lumenMatchAlert',
      key: 'lumenMatchAlert',
      name: CORE_NOTIFICATION_TEMPLATE_METADATA[0].name,
      description: CORE_NOTIFICATION_TEMPLATE_METADATA[0].description,
      subject: 'Stored Subject',
      body: 'Stored Body',
      isCore: true,
      isEnabled: true,
      createdAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
      updatedAt: NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
    });
    expect(first.templates[1].subject).toBe(DEFAULT_SYSTEM_SETTINGS.notifications.templates.subscriptionExpiry.subject);
    expect(first).toEqual(second);
  });

  it('backfills missing core records in partial arrays while retaining custom records and core disabled states', () => {
    const persistedTs = new Date('2026-12-10T08:00:00.000Z');
    const partialArray = [
      {
        id: 'core-lumenMatchAlert',
        key: 'lumenMatchAlert',
        name: 'Lumen Match Alert',
        description: 'Custom desc',
        subject: 'Stored Core Subject',
        body: 'Stored Core Body',
        isCore: true,
        isEnabled: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-02T00:00:00.000Z',
      },
      {
        id: 'custom-uuid-1',
        key: 'Welcome_Custom',
        name: 'Welcome Custom',
        description: 'Custom greeting',
        subject: 'Hi!',
        body: 'Welcome aboard.',
        isCore: false,
        isEnabled: false,
        createdAt: '2026-12-03T00:00:00.000Z',
        updatedAt: '2026-12-04T00:00:00.000Z',
      },
    ];

    const result = SystemSettingsPersistenceMapper.normalizeNotificationTemplates(partialArray, persistedTs);

    expect(result.needsMigration).toBe(true);
    expect(result.templates).toHaveLength(CORE_NOTIFICATION_TEMPLATE_METADATA.length + 1);
    expect(result.templates[0].isEnabled).toBe(false);
    expect(result.templates[0].createdAt).toBe('2026-12-01T00:00:00.000Z');
    expect(result.templates[1]).toMatchObject({
      id: 'custom-uuid-1',
      key: 'welcome_custom',
      isCore: false,
      isEnabled: false,
    });
    expect(result.templates[2]).toMatchObject({
      id: 'core-subscriptionExpiry',
      key: 'subscriptionExpiry',
      isCore: true,
      isEnabled: true,
      createdAt: persistedTs.toISOString(),
      updatedAt: persistedTs.toISOString(),
    });
  });
});
