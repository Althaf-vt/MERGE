import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../constants/system-settings-error-messages.constant';
import { SYSTEM_SETTINGS_BOUNDS } from '../constants/system-settings.constants';
import { NotificationTemplateCopy } from '../interfaces/system-settings.types';

export class NotificationTemplateVO {
  private readonly _subject: string;
  private readonly _body: string;

  constructor(copy: NotificationTemplateCopy, name: string) {
    const subject = copy.subject.trim();
    const body = copy.body.trim();

    if (
      subject.length === 0 ||
      subject.length > SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH
    ) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_LENGTH(
          `${name}.subject`,
          SYSTEM_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH,
        ),
      );
    }

    if (
      body.length === 0 ||
      body.length > SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH
    ) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_TEMPLATE_LENGTH(
          `${name}.body`,
          SYSTEM_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH,
        ),
      );
    }

    this._subject = subject;
    this._body = body;
  }

  toJSON(): NotificationTemplateCopy {
    return {
      subject: this._subject,
      body: this._body,
    };
  }

  equals(other: NotificationTemplateVO): boolean {
    return this._subject === other._subject && this._body === other._body;
  }
}
