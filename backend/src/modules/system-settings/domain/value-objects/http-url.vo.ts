import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../constants/system-settings-error-messages.constant';

export class HttpUrlVO {
  private readonly _value: string;

  private constructor(value: string) {
    this._value = value;
  }

  public static fromOptional(raw: string, field: string): HttpUrlVO {
    const trimmed = raw.trim();
    if (!trimmed) {
      return new HttpUrlVO('');
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
      return new HttpUrlVO(trimmed);
    } catch {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_URL_FORMAT(field),
      );
    }
  }

  getValue(): string {
    return this._value;
  }

  equals(other: HttpUrlVO): boolean {
    return this._value === other.getValue();
  }
}
