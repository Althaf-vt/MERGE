import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../constants/system-settings-error-messages.constant';
import {
  SYSTEM_SETTINGS_DEFAULT_VERSION,
  SYSTEM_SETTINGS_LEGACY_VERSION_MAJOR,
  SYSTEM_SETTINGS_LEGACY_VERSION_MINOR,
  SYSTEM_SETTINGS_VERSION_REGEX,
} from '../constants/system-settings.constants';

/** Value object representing a strict MAJOR.MINOR.PATCH system settings semantic version. */
export class SystemSettingsVersionVO {
  private readonly _major: number;
  private readonly _minor: number;
  private readonly _patch: number;

  private constructor(major: number, minor: number, patch: number) {
    this._major = major;
    this._minor = minor;
    this._patch = patch;
  }

  /** Creates the default initial SemVer (`1.0.0`). */
  public static createDefault(): SystemSettingsVersionVO {
    return SystemSettingsVersionVO.fromString(SYSTEM_SETTINGS_DEFAULT_VERSION);
  }

  /** Parses and validates a strict `MAJOR.MINOR.PATCH` string with safe integer components. */
  public static fromString(raw: string): SystemSettingsVersionVO {
    if (typeof raw !== 'string') {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_SETTINGS_VERSION);
    }

    const match = SYSTEM_SETTINGS_VERSION_REGEX.exec(raw);
    if (!match) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_SETTINGS_VERSION);
    }

    const major = Number(match[1]);
    const minor = Number(match[2]);
    const patch = Number(match[3]);

    if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor) || !Number.isSafeInteger(patch)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_SETTINGS_VERSION);
    }

    return new SystemSettingsVersionVO(major, minor, patch);
  }

  /** Converts a positive integer legacy version `N` into `1.0.(N-1)`. */
  public static fromLegacyNumeric(legacyVersion: number): SystemSettingsVersionVO {
    if (typeof legacyVersion !== 'number' || !Number.isSafeInteger(legacyVersion) || legacyVersion < 1) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_LEGACY_VERSION_REVISION,
      );
    }

    return new SystemSettingsVersionVO(
      SYSTEM_SETTINGS_LEGACY_VERSION_MAJOR,
      SYSTEM_SETTINGS_LEGACY_VERSION_MINOR,
      legacyVersion - 1,
    );
  }

  /** Returns a new version with `patch` incremented by 1. */
  public bumpPatch(): SystemSettingsVersionVO {
    const nextPatch = this._patch + 1;
    if (!Number.isSafeInteger(nextPatch)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_SETTINGS_VERSION);
    }

    return new SystemSettingsVersionVO(this._major, this._minor, nextPatch);
  }

  /** Returns a new version with `minor` incremented by 1 and `patch` reset to 0. */
  public bumpMinor(): SystemSettingsVersionVO {
    const nextMinor = this._minor + 1;
    if (!Number.isSafeInteger(nextMinor)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_SETTINGS_VERSION);
    }

    return new SystemSettingsVersionVO(this._major, nextMinor, 0);
  }

  public get major(): number {
    return this._major;
  }

  public get minor(): number {
    return this._minor;
  }

  public get patch(): number {
    return this._patch;
  }

  public getValue(): string {
    return `${this._major}.${this._minor}.${this._patch}`;
  }

  public toString(): string {
    return this.getValue();
  }

  public equals(other: SystemSettingsVersionVO): boolean {
    return this._major === other._major && this._minor === other._minor && this._patch === other._patch;
  }
}
