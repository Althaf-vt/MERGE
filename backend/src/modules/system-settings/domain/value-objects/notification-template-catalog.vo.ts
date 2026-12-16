import { randomUUID } from 'node:crypto';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../constants/system-settings-error-messages.constant';
import { SYSTEM_SETTINGS_BOUNDS } from '../constants/system-settings.constants';
import {
  NotificationTemplateCatalogEntryInput,
  NotificationTemplateCatalogReconcileResult,
  NotificationTemplateEditableInput,
  NotificationTemplateRecord,
} from '../interfaces/system-settings.types';
import { NotificationTemplateVO } from './notification-template.vo';

/** Domain service/VO reconciling submitted notification template catalog edits against the prior catalog. */
export class NotificationTemplateCatalogVO {
  /** Reconciles submitted catalog entries by stable ID, enforcing core protection, uniqueness, and version bump rules. */
  public static reconcile(
    priorRecords: readonly NotificationTemplateRecord[],
    submitted: readonly NotificationTemplateCatalogEntryInput[],
    now: Date = new Date(),
  ): NotificationTemplateCatalogReconcileResult {
    const priorById = new Map<string, NotificationTemplateRecord>(priorRecords.map((record) => [record.id, record]));
    const seenIds = new Set<string>();
    const seenKeysLower = new Set<string>();
    const reconciled: NotificationTemplateRecord[] = [];
    const timestampIso = now.toISOString();

    let hasCustomAddition = false;
    let customCount = 0;

    for (const entry of submitted) {
      const rawId = typeof entry.id === 'string' ? entry.id.trim() : '';

      if (rawId.length > 0) {
        const updatedRecord = NotificationTemplateCatalogVO._reconcileExisting(
          rawId,
          entry,
          priorById,
          seenIds,
          seenKeysLower,
          timestampIso,
        );
        if (!updatedRecord.isCore) {
          customCount += 1;
        }
        reconciled.push(updatedRecord);
        continue;
      }

      hasCustomAddition = true;
      customCount += 1;
      reconciled.push(NotificationTemplateCatalogVO._createCustom(entry, seenKeysLower, timestampIso));
    }

    for (const prior of priorRecords) {
      if (prior.isCore && !seenIds.has(prior.id)) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          SYSTEM_SETTINGS_ERROR_MESSAGES.CORE_TEMPLATE_PROTECTED(prior.key),
        );
      }
    }

    if (customCount > SYSTEM_SETTINGS_BOUNDS.MAX_CUSTOM_TEMPLATES) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.MAX_CUSTOM_TEMPLATES_EXCEEDED(SYSTEM_SETTINGS_BOUNDS.MAX_CUSTOM_TEMPLATES),
      );
    }

    const hasCustomDeletion = priorRecords.some((prior) => !prior.isCore && !seenIds.has(prior.id));
    return {
      templates: reconciled,
      bumpType: hasCustomAddition || hasCustomDeletion ? 'minor' : 'patch',
    };
  }

  private static _reconcileExisting(
    id: string,
    entry: NotificationTemplateCatalogEntryInput,
    priorById: Map<string, NotificationTemplateRecord>,
    seenIds: Set<string>,
    seenKeysLower: Set<string>,
    timestampIso: string,
  ): NotificationTemplateRecord {
    if (seenIds.has(id)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.DUPLICATE_TEMPLATE_ID(id));
    }
    seenIds.add(id);

    const prior = priorById.get(id);
    if (!prior) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.UNKNOWN_TEMPLATE_ID(id));
    }

    if (entry.isCore !== undefined && entry.isCore !== prior.isCore) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        prior.isCore
          ? SYSTEM_SETTINGS_ERROR_MESSAGES.CORE_TEMPLATE_FLAG_IMMUTABLE(prior.key)
          : SYSTEM_SETTINGS_ERROR_MESSAGES.CUSTOM_TEMPLATE_FLAG_IMMUTABLE(prior.key),
      );
    }

    const normalized = NotificationTemplateVO.validateEditableInput(entry, prior.isCore);
    if (prior.isCore && normalized.key !== prior.key) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.CORE_TEMPLATE_KEY_IMMUTABLE(prior.key),
      );
    }

    NotificationTemplateCatalogVO._claimUniqueKey(normalized.key, seenKeysLower);
    const edited = NotificationTemplateCatalogVO._hasEditableChanges(prior, normalized);

    const candidate: NotificationTemplateRecord = {
      id: prior.id,
      ...normalized,
      isCore: prior.isCore,
      createdAt: prior.createdAt,
      updatedAt: edited ? timestampIso : prior.updatedAt,
    };

    return NotificationTemplateVO.fromRecord(candidate).toRecord() as NotificationTemplateRecord;
  }

  private static _createCustom(
    entry: NotificationTemplateCatalogEntryInput,
    seenKeysLower: Set<string>,
    timestampIso: string,
  ): NotificationTemplateRecord {
    if (entry.isCore === true) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.CUSTOM_TEMPLATE_FLAG_IMMUTABLE(entry.key),
      );
    }

    const normalized = NotificationTemplateVO.validateEditableInput(entry, false);
    NotificationTemplateCatalogVO._claimUniqueKey(normalized.key, seenKeysLower);

    const candidate: NotificationTemplateRecord = {
      id: randomUUID(),
      ...normalized,
      isCore: false,
      createdAt: timestampIso,
      updatedAt: timestampIso,
    };

    return NotificationTemplateVO.fromRecord(candidate).toRecord() as NotificationTemplateRecord;
  }

  private static _claimUniqueKey(key: string, seenKeysLower: Set<string>): void {
    const keyLower = key.toLowerCase();
    if (seenKeysLower.has(keyLower)) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.DUPLICATE_TEMPLATE_KEY(key),
      );
    }
    seenKeysLower.add(keyLower);
  }

  private static _hasEditableChanges(
    prior: NotificationTemplateRecord,
    next: NotificationTemplateEditableInput,
  ): boolean {
    return (
      prior.key !== next.key ||
      prior.name !== next.name ||
      prior.description !== next.description ||
      prior.subject !== next.subject ||
      prior.body !== next.body ||
      prior.isEnabled !== next.isEnabled
    );
  }
}
