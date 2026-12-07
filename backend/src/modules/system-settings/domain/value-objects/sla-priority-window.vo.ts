import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../constants/system-settings-error-messages.constant';
import { SYSTEM_SETTINGS_BOUNDS } from '../constants/system-settings.constants';
import { SlaPriorityWindow } from '../interfaces/system-settings.types';

export class SlaPriorityWindowVO {
  private readonly _firstResponseMinutes: number;
  private readonly _resolutionMinutes: number;

  constructor(window: SlaPriorityWindow, priority: string) {
    if (
      !Number.isFinite(window.firstResponseMinutes) ||
      !Number.isFinite(window.resolutionMinutes) ||
      window.firstResponseMinutes < SYSTEM_SETTINGS_BOUNDS.SLA_MINUTES_MIN ||
      window.resolutionMinutes <= window.firstResponseMinutes
    ) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SYSTEM_SETTINGS_ERROR_MESSAGES.INVALID_SLA_RESOLUTION_WINDOW(priority),
      );
    }

    this._firstResponseMinutes = window.firstResponseMinutes;
    this._resolutionMinutes = window.resolutionMinutes;
  }

  toJSON(): SlaPriorityWindow {
    return {
      firstResponseMinutes: this._firstResponseMinutes,
      resolutionMinutes: this._resolutionMinutes,
    };
  }

  equals(other: SlaPriorityWindowVO): boolean {
    return (
      this._firstResponseMinutes === other._firstResponseMinutes &&
      this._resolutionMinutes === other._resolutionMinutes
    );
  }
}
