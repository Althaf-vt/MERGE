import {
  CORE_NOTIFICATION_TEMPLATE_METADATA,
  DEFAULT_SYSTEM_SETTINGS,
  NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
  SYSTEM_SETTINGS_DEFAULT_REVISION,
} from '../../../domain/constants/system-settings.constants';
import { SystemSettingsAggregate } from '../../../domain/entities/system-settings.entity';
import { SettingsSection } from '../../../domain/enums/system-settings.enums';
import { NotificationTemplateCopy, NotificationTemplateRecord } from '../../../domain/interfaces/system-settings.types';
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

  /** Normalizes legacy map or array notification templates into full core-complete records. */
  public static normalizeNotificationTemplates(
    rawTemplates: unknown,
    fallbackTimestamp?: Date | string,
  ): { templates: NotificationTemplateRecord[]; needsMigration: boolean } {
    const fallbackIso = SystemSettingsPersistenceMapper._resolveTimestamp(
      fallbackTimestamp,
      NOTIFICATION_TEMPLATE_FALLBACK_TIMESTAMP,
    );

    if (!Array.isArray(rawTemplates)) {
      const entryByKey = new Map<string, unknown>(
        rawTemplates && typeof rawTemplates === 'object' ? Object.entries(rawTemplates) : [],
      );
      const templates = CORE_NOTIFICATION_TEMPLATE_METADATA.map((meta) => {
        const defaults = SystemSettingsPersistenceMapper._getDefaultCoreCopy(meta.key);
        const rawEntry = entryByKey.get(meta.key);
        const entryObj = rawEntry && typeof rawEntry === 'object' ? (rawEntry as Record<string, unknown>) : undefined;

        return {
          id: meta.id,
          key: meta.key,
          name: meta.name,
          description: meta.description,
          subject: SystemSettingsPersistenceMapper._pickNonEmptyString(entryObj?.subject, defaults.subject),
          body: SystemSettingsPersistenceMapper._pickNonEmptyString(entryObj?.body, defaults.body),
          isCore: true,
          isEnabled: true,
          createdAt: fallbackIso,
          updatedAt: fallbackIso,
        };
      });

      return { templates, needsMigration: true };
    }

    const coreMetaByLowerKey = new Map(
      CORE_NOTIFICATION_TEMPLATE_METADATA.map((meta) => [meta.key.toLowerCase(), meta]),
    );
    const seenCoreKeys = new Set<string>();
    const templates: NotificationTemplateRecord[] = [];
    let needsMigration = false;

    for (const item of rawTemplates) {
      if (!item || typeof item !== 'object') {
        needsMigration = true;
        continue;
      }

      const rawObj = item as Record<string, unknown>;
      const rawKey = typeof rawObj.key === 'string' ? rawObj.key.trim() : '';
      const coreMeta = coreMetaByLowerKey.get(rawKey.toLowerCase());

      if (coreMeta) {
        if (seenCoreKeys.has(coreMeta.key)) {
          needsMigration = true;
          continue;
        }
        seenCoreKeys.add(coreMeta.key);
        const defaults = SystemSettingsPersistenceMapper._getDefaultCoreCopy(coreMeta.key);
        const id = SystemSettingsPersistenceMapper._pickNonEmptyString(rawObj.id, coreMeta.id);
        if (id !== rawObj.id) {
          needsMigration = true;
        }
        templates.push({
          id,
          key: coreMeta.key,
          name: SystemSettingsPersistenceMapper._pickNonEmptyString(rawObj.name, coreMeta.name),
          description: typeof rawObj.description === 'string' ? rawObj.description.trim() : coreMeta.description,
          subject: SystemSettingsPersistenceMapper._pickNonEmptyString(rawObj.subject, defaults.subject),
          body: SystemSettingsPersistenceMapper._pickNonEmptyString(rawObj.body, defaults.body),
          isCore: true,
          isEnabled: typeof rawObj.isEnabled === 'boolean' ? rawObj.isEnabled : true,
          createdAt: SystemSettingsPersistenceMapper._resolveTimestamp(rawObj.createdAt, fallbackIso),
          updatedAt: SystemSettingsPersistenceMapper._resolveTimestamp(rawObj.updatedAt, fallbackIso),
        });
        continue;
      }

      if (typeof rawObj.id !== 'string' || rawObj.id.trim().length === 0 || rawKey.length === 0) {
        needsMigration = true;
        continue;
      }

      templates.push({
        id: rawObj.id.trim(),
        key: rawKey.toLowerCase(),
        name: SystemSettingsPersistenceMapper._pickNonEmptyString(rawObj.name, rawKey),
        description: typeof rawObj.description === 'string' ? rawObj.description.trim() : '',
        subject: SystemSettingsPersistenceMapper._pickNonEmptyString(rawObj.subject, rawKey),
        body: SystemSettingsPersistenceMapper._pickNonEmptyString(rawObj.body, rawKey),
        isCore: false,
        isEnabled: typeof rawObj.isEnabled === 'boolean' ? rawObj.isEnabled : true,
        createdAt: SystemSettingsPersistenceMapper._resolveTimestamp(rawObj.createdAt, fallbackIso),
        updatedAt: SystemSettingsPersistenceMapper._resolveTimestamp(rawObj.updatedAt, fallbackIso),
      });
    }

    for (const meta of CORE_NOTIFICATION_TEMPLATE_METADATA) {
      if (!seenCoreKeys.has(meta.key)) {
        needsMigration = true;
        const defaults = SystemSettingsPersistenceMapper._getDefaultCoreCopy(meta.key);
        templates.push({
          id: meta.id,
          key: meta.key,
          name: meta.name,
          description: meta.description,
          subject: defaults.subject,
          body: defaults.body,
          isCore: true,
          isEnabled: true,
          createdAt: fallbackIso,
          updatedAt: fallbackIso,
        });
      }
    }

    return { templates, needsMigration };
  }

  private static _getDefaultCoreCopy(key: string): NotificationTemplateCopy {
    switch (key) {
      case 'lumenMatchAlert':
        return DEFAULT_SYSTEM_SETTINGS.notifications.templates.lumenMatchAlert;
      case 'subscriptionExpiry':
        return DEFAULT_SYSTEM_SETTINGS.notifications.templates.subscriptionExpiry;
      case 'inactivityReminder':
        return DEFAULT_SYSTEM_SETTINGS.notifications.templates.inactivityReminder;
      default:
        return DEFAULT_SYSTEM_SETTINGS.notifications.templates.maintenanceNotice;
    }
  }

  private static _pickNonEmptyString(raw: unknown, fallback: string): string {
    return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : fallback;
  }

  private static _resolveTimestamp(raw: unknown, fallbackIso: string): string {
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
      return raw.toISOString();
    }
    if (typeof raw === 'string' && raw.trim().length > 0 && !Number.isNaN(Date.parse(raw.trim()))) {
      return new Date(raw.trim()).toISOString();
    }
    return fallbackIso;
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
