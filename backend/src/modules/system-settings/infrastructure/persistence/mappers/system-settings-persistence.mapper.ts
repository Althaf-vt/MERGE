import {
  DEFAULT_SYSTEM_SETTINGS,
  SYSTEM_SETTINGS_DEFAULT_REVISION,
} from '../../../domain/constants/system-settings.constants';
import { SystemSettingsAggregate } from '../../../domain/entities/system-settings.entity';
import { SettingsSection } from '../../../domain/enums/system-settings.enums';
import { SystemSettingsVersionVO } from '../../../domain/value-objects/system-settings-version.vo';
import { SYSTEM_SETTINGS_SECTION_FIELDS } from '../../constants/system-settings-persistence.constant';
import { SystemSettingsPersistenceRecord } from '../system-settings.schema';

export class SystemSettingsPersistenceMapper {
  public static getSectionField(section: SettingsSection): string {
    return SYSTEM_SETTINGS_SECTION_FIELDS[section];
  }

  // Derives a safe positive integer revision from a legacy numeric version field. */
  public static deriveLegacyRevision(rawVersion: unknown): number {
    return typeof rawVersion === 'number' &&
      Number.isSafeInteger(rawVersion) &&
      rawVersion >= SYSTEM_SETTINGS_DEFAULT_REVISION
      ? rawVersion
      : SYSTEM_SETTINGS_DEFAULT_REVISION;
  }

  public static toDomain(raw: SystemSettingsPersistenceRecord): SystemSettingsAggregate {
    const rawSupport = raw.support ?? DEFAULT_SYSTEM_SETTINGS.support;
    const rawSla = rawSupport.supportSlaDefaults ?? DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults;
    const rawNotifications = raw.notifications ?? DEFAULT_SYSTEM_SETTINGS.notifications;
    const rawTemplates = rawNotifications.templates ?? DEFAULT_SYSTEM_SETTINGS.notifications.templates;

    const hasValidRevision =
      typeof raw.revision === 'number' &&
      Number.isSafeInteger(raw.revision) &&
      raw.revision >= SYSTEM_SETTINGS_DEFAULT_REVISION;
    const revision = hasValidRevision
      ? (raw.revision as number)
      : SystemSettingsPersistenceMapper.deriveLegacyRevision(raw.version);
    const version =
      hasValidRevision && typeof raw.version === 'string'
        ? SystemSettingsVersionVO.fromString(raw.version).getValue()
        : SystemSettingsVersionVO.fromLegacyNumeric(revision).getValue();

    return SystemSettingsAggregate.restore({
      id: String(raw._id),
      settingsKey: raw.settingsKey,
      revision,
      version,
      general: {
        ...DEFAULT_SYSTEM_SETTINGS.general,
        ...(raw.general ?? {}),
      },
      authentication: {
        ...DEFAULT_SYSTEM_SETTINGS.authentication,
        ...(raw.authentication ?? {}),
      },
      monetization: {
        ...DEFAULT_SYSTEM_SETTINGS.monetization,
        ...(raw.monetization ?? {}),
      },
      aiFeatures: {
        ...DEFAULT_SYSTEM_SETTINGS.aiFeatures,
        ...(raw.aiFeatures ?? {}),
      },
      moderation: {
        ...DEFAULT_SYSTEM_SETTINGS.moderation,
        ...(raw.moderation ?? {}),
      },
      support: {
        ...DEFAULT_SYSTEM_SETTINGS.support,
        ...rawSupport,
        supportSlaDefaults: {
          P0: {
            ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P0,
            ...(rawSla.P0 ?? {}),
          },
          P1: {
            ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P1,
            ...(rawSla.P1 ?? {}),
          },
          P2: {
            ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P2,
            ...(rawSla.P2 ?? {}),
          },
          P3: {
            ...DEFAULT_SYSTEM_SETTINGS.support.supportSlaDefaults.P3,
            ...(rawSla.P3 ?? {}),
          },
        },
      },
      notifications: {
        ...DEFAULT_SYSTEM_SETTINGS.notifications,
        ...rawNotifications,
        templates: {
          lumenMatchAlert: {
            ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.lumenMatchAlert,
            ...(rawTemplates.lumenMatchAlert ?? {}),
          },
          subscriptionExpiry: {
            ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.subscriptionExpiry,
            ...(rawTemplates.subscriptionExpiry ?? {}),
          },
          inactivityReminder: {
            ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.inactivityReminder,
            ...(rawTemplates.inactivityReminder ?? {}),
          },
          maintenanceNotice: {
            ...DEFAULT_SYSTEM_SETTINGS.notifications.templates.maintenanceNotice,
            ...(rawTemplates.maintenanceNotice ?? {}),
          },
        },
      },
      lastUpdatedByAdminId: raw.lastUpdatedByAdminId ?? null,
      lastUpdatedSection: raw.lastUpdatedSection ?? null,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }

  public static toPersistence(entity: SystemSettingsAggregate): Record<string, unknown> {
    const snapshot = entity.toSnapshot();
    return {
      settingsKey: snapshot.settingsKey,
      revision: snapshot.revision,
      version: snapshot.version,
      general: snapshot.general,
      authentication: snapshot.authentication,
      monetization: snapshot.monetization,
      aiFeatures: snapshot.aiFeatures,
      moderation: snapshot.moderation,
      support: snapshot.support,
      notifications: snapshot.notifications,
      lastUpdatedByAdminId: snapshot.lastUpdatedByAdminId ?? null,
      lastUpdatedSection: snapshot.lastUpdatedSection ?? null,
    };
  }
}
