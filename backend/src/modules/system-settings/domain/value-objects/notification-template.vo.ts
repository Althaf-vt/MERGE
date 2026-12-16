import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../constants/system-settings-error-messages.constant';
import {
  CORE_NOTIFICATION_TEMPLATE_KEYS,
  NOTIFICATION_TEMPLATE_KEY_REGEX,
  SYSTEM_SETTINGS_BOUNDS,
} from '../constants/system-settings.constants';
import {
  NotificationTemplateCopy,
  NotificationTemplateEditableInput,
  NotificationTemplateRecord,
} from '../interfaces/system-settings.types';

/** Value object validating notification template copy and full template records. */
export class NotificationTemplateVO {
  private readonly _subject: string;
  private readonly _body: string;
  private readonly _record: NotificationTemplateRecord | null;

  constructor(copy: NotificationTemplateCopy, name: string, record: NotificationTemplateRecord | null = null) {
    const subject = NotificationTemplateVO._validateCopyText(
      copy.subject,
      `${name}.subject`,
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH,
    );
    const body = NotificationTemplateVO._validateCopyText(
      copy.body,
      `${name}.body`,
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH,
    );

    this._subject = subject;
    this._body = body;
    this._record = record ? { ...record } : null;
  }

  /** Validates and normalizes a full notification template record. */
  public static fromRecord(record: NotificationTemplateRecord): NotificationTemplateVO {
    if (typeof record.id !== 'string' || record.id.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_ID);
    }
    if (typeof record.isCore !== 'boolean') {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_FLAG('isCore'),
      );
    }

    const createdAt = NotificationTemplateVO._validateTimestamp(record.createdAt, 'createdAt');
    const updatedAt = NotificationTemplateVO._validateTimestamp(record.updatedAt, 'updatedAt');
    const normalized = NotificationTemplateVO.validateEditableInput(record, record.isCore);

    const normalizedRecord: NotificationTemplateRecord = {
      id: record.id.trim(),
      ...normalized,
      isCore: record.isCore,
      createdAt,
      updatedAt,
    };

    return new NotificationTemplateVO(
      { subject: normalizedRecord.subject, body: normalizedRecord.body },
      normalizedRecord.key,
      normalizedRecord,
    );
  }

  /** Validates and normalizes editable template metadata and copy fields. */
  public static validateEditableInput(
    input: NotificationTemplateEditableInput,
    isCore = false,
  ): NotificationTemplateEditableInput {
    const key = NotificationTemplateVO.normalizeKey(input.key, isCore);
    const name = NotificationTemplateVO._validateBoundedText(
      input.name,
      'name',
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_NAME_MIN_LENGTH,
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_NAME_MAX_LENGTH,
    );
    const description = NotificationTemplateVO._validateBoundedText(
      input.description,
      'description',
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_DESC_MIN_LENGTH,
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_DESC_MAX_LENGTH,
    );
    const subject = NotificationTemplateVO._validateBoundedText(
      input.subject,
      'subject',
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MIN_LENGTH,
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH,
    );
    const body = NotificationTemplateVO._validateBoundedText(
      input.body,
      'body',
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MIN_LENGTH,
      SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH,
    );

    if (typeof input.isEnabled !== 'boolean') {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_FLAG('isEnabled'),
      );
    }

    return {
      key,
      name,
      description,
      subject,
      body,
      isEnabled: input.isEnabled,
    };
  }

  /** Validates template key syntax and bounds, preserving core casing and lowercasing custom keys. */
  public static normalizeKey(rawKey: string, isCore = false): string {
    if (typeof rawKey !== 'string') {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_KEY);
    }

    const trimmed = rawKey.trim();
    if (
      trimmed.length < SYSTEM_SETTINGS_BOUNDS.TEMPLATE_KEY_MIN_LENGTH ||
      trimmed.length > SYSTEM_SETTINGS_BOUNDS.TEMPLATE_KEY_MAX_LENGTH ||
      !NOTIFICATION_TEMPLATE_KEY_REGEX.test(trimmed)
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_KEY);
    }

    if (isCore) {
      const matchedCore = CORE_NOTIFICATION_TEMPLATE_KEYS.find(
        (coreKey) => coreKey.toLowerCase() === trimmed.toLowerCase(),
      );
      if (matchedCore) {
        return matchedCore;
      }
    }

    return trimmed.toLowerCase();
  }

  public toJSON(): NotificationTemplateCopy {
    return {
      subject: this._subject,
      body: this._body,
    };
  }

  public toRecord(): NotificationTemplateRecord | null {
    return this._record ? { ...this._record } : null;
  }

  public equals(other: NotificationTemplateVO): boolean {
    if (this._record && other._record) {
      return (
        this._record.id === other._record.id &&
        this._record.key === other._record.key &&
        this._record.name === other._record.name &&
        this._record.description === other._record.description &&
        this._record.subject === other._record.subject &&
        this._record.body === other._record.body &&
        this._record.isCore === other._record.isCore &&
        this._record.isEnabled === other._record.isEnabled &&
        this._record.createdAt === other._record.createdAt &&
        this._record.updatedAt === other._record.updatedAt
      );
    }

    if (this._record || other._record) {
      return false;
    }

    return this._subject === other._subject && this._body === other._body;
  }

  private static _validateCopyText(raw: string, field: string, maxLength: number): string {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (trimmed.length === 0 || trimmed.length > maxLength) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_LENGTH(field, maxLength),
      );
    }
    return trimmed;
  }

  private static _validateBoundedText(raw: string, field: string, minLength: number, maxLength: number): string {
    if (typeof raw !== 'string') {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_FIELD_LENGTH(field, minLength, maxLength),
      );
    }
    const trimmed = raw.trim();
    if (trimmed.length < minLength || trimmed.length > maxLength) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_FIELD_LENGTH(field, minLength, maxLength),
      );
    }
    return trimmed;
  }

  private static _validateTimestamp(raw: string, field: string): string {
    if (typeof raw !== 'string' || raw.trim().length === 0 || Number.isNaN(Date.parse(raw.trim()))) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_TIMESTAMP(field),
      );
    }
    return raw.trim();
  }
}
