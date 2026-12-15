import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { LUMEN_ERROR_MESSAGES } from '../constants/lumen-error-messages.constant';
import { LUMEN_POLICY, LUMEN_TIME_CONSTANTS } from '../constants/lumen.constants';
import { LocalClockParts, ReconcileScheduleInput, ReconcileScheduleResult } from '../interfaces/lumen-schedule.types';

export class LumenSchedulePolicy {
  private static assertValidDate(now: Date): void {
    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.INVALID_DATE);
    }
  }

  public static getDormantCutoff(now: Date): Date {
    LumenSchedulePolicy.assertValidDate(now);
    return new Date(now.getTime() - LUMEN_POLICY.DORMANT_USER_MAX_INACTIVE_DAYS * LUMEN_TIME_CONSTANTS.MS_PER_DAY);
  }

  public static isUserDormant(lastLogin: Date | null | undefined, now: Date): boolean {
    if (!lastLogin) {
      return true;
    }
    return lastLogin < LumenSchedulePolicy.getDormantCutoff(now);
  }

  public static isScheduleEligible(
    schedule: {
      isAccountActive: boolean;
      isKycApproved: boolean;
      castingDirectorCompleted: boolean;
      lumenEnabled: boolean;
    } | null,
  ): boolean {
    return Boolean(
      schedule &&
      schedule.isAccountActive &&
      schedule.isKycApproved &&
      schedule.castingDirectorCompleted &&
      schedule.lumenEnabled,
    );
  }

  public static resolveValidTimezone(timezone: string | null | undefined): string {
    const trimmed = timezone?.trim();
    if (!trimmed) {
      return LUMEN_POLICY.DEFAULT_TIMEZONE;
    }

    try {
      return new Intl.DateTimeFormat(LUMEN_TIME_CONSTANTS.INTL_LOCALE_US, { timeZone: trimmed }).resolvedOptions()
        .timeZone;
    } catch {
      return LUMEN_POLICY.DEFAULT_TIMEZONE;
    }
  }

  public static getLocalClockParts(now: Date, timezone: string): LocalClockParts {
    LumenSchedulePolicy.assertValidDate(now);
    const validTimezone = LumenSchedulePolicy.resolveValidTimezone(timezone);
    const formatter = new Intl.DateTimeFormat(LUMEN_TIME_CONSTANTS.INTL_LOCALE_ISO_DATE, {
      timeZone: validTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    });

    const parts = formatter.formatToParts(now);
    const getPart = (type: Intl.DateTimeFormatPartTypes): string =>
      parts.find((part) => part.type === type)?.value ?? '';

    const year = getPart('year');
    const month = getPart('month');
    const day = getPart('day');
    const hour = Number.parseInt(getPart('hour'), 10);

    return {
      localDate: `${year}-${month}-${day}`,
      localHour: Number.isFinite(hour) ? hour : 0,
    };
  }

  public static getTimezoneOffsetMinutes(now: Date, timezone: string): number {
    LumenSchedulePolicy.assertValidDate(now);
    const validTimezone = LumenSchedulePolicy.resolveValidTimezone(timezone);
    const formatter = new Intl.DateTimeFormat(LUMEN_TIME_CONSTANTS.INTL_LOCALE_US, {
      timeZone: validTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });

    const parts = formatter.formatToParts(now);
    const getNum = (type: Intl.DateTimeFormatPartTypes): number =>
      Number.parseInt(parts.find((part) => part.type === type)?.value ?? '0', 10);

    const localAsUtcMs = Date.UTC(
      getNum('year'),
      getNum('month') - 1,
      getNum('day'),
      getNum('hour'),
      getNum('minute'),
      getNum('second'),
    );

    return Math.round((localAsUtcMs - now.getTime()) / LUMEN_TIME_CONSTANTS.MS_PER_MINUTE);
  }

  public static localHourToUtcHour(localHour: number, now: Date, timezone: string): number {
    LumenSchedulePolicy.assertValidDate(now);
    const validTimezone = LumenSchedulePolicy.resolveValidTimezone(timezone);
    const { localDate } = LumenSchedulePolicy.getLocalClockParts(now, validTimezone);
    const [year, month, day] = localDate.split('-').map((segment) => Number.parseInt(segment, 10));

    // Evaluate offset at the target local hour on localDate to handle DST transitions accurately
    const initialOffset = LumenSchedulePolicy.getTimezoneOffsetMinutes(now, validTimezone);
    const targetUtcGuessMs =
      Date.UTC(year, month - 1, day, localHour, 0, 0) - initialOffset * LUMEN_TIME_CONSTANTS.MS_PER_MINUTE;
    const effectiveOffset = LumenSchedulePolicy.getTimezoneOffsetMinutes(new Date(targetUtcGuessMs), validTimezone);

    const targetLocalMinutes = localHour * LUMEN_TIME_CONSTANTS.MINUTES_PER_HOUR;
    const utcMinutes =
      (((targetLocalMinutes - effectiveOffset) % LUMEN_TIME_CONSTANTS.MINUTES_PER_DAY) +
        LUMEN_TIME_CONSTANTS.MINUTES_PER_DAY) %
      LUMEN_TIME_CONSTANTS.MINUTES_PER_DAY;
    return Math.floor(utcMinutes / LUMEN_TIME_CONSTANTS.MINUTES_PER_HOUR);
  }

  public static reconcileDailySchedule(input: ReconcileScheduleInput): ReconcileScheduleResult {
    const now = input.now ?? new Date();
    LumenSchedulePolicy.assertValidDate(now);
    const randomFn = input.randomFn ?? Math.random;
    const validTimezone = LumenSchedulePolicy.resolveValidTimezone(input.timezone);
    const { localDate, localHour } = LumenSchedulePolicy.getLocalClockParts(now, validTimezone);

    const isNewLocalDay = localDate !== input.lastLumenResetLocalDate;
    const effectiveGeneratedToday = isNewLocalDay ? 0 : Math.max(0, input.generatedToday);

    const keptUtcHours = isNewLocalDay
      ? []
      : Array.from(
          new Set(
            input.existingDailyMatchHours.filter(
              (hour) =>
                Number.isInteger(hour) && hour >= LUMEN_POLICY.UTC_HOUR_MIN && hour <= LUMEN_POLICY.UTC_HOUR_MAX,
            ),
          ),
        );

    const targetQuota = Math.max(0, input.targetQuota);
    const slotsNeeded = Math.max(0, targetQuota - effectiveGeneratedToday - keptUtcHours.length);

    if (slotsNeeded === 0) {
      return {
        dailyMatchHours: [...keptUtcHours].sort((a, b) => a - b),
        localDate,
        resetDailyCounter: isNewLocalDay,
      };
    }

    const startLocalHour = isNewLocalDay
      ? LUMEN_POLICY.WAKING_HOUR_START
      : Math.max(LUMEN_POLICY.WAKING_HOUR_START, localHour + 1);
    const currentUtcHour = now.getUTCHours();

    const candidateUtcHours: number[] = [];
    for (let hour = startLocalHour; hour <= LUMEN_POLICY.WAKING_HOUR_END; hour += 1) {
      const utcHour = LumenSchedulePolicy.localHourToUtcHour(hour, now, validTimezone);
      const isCurrentHourSameDay = !isNewLocalDay && utcHour === currentUtcHour;
      if (!isCurrentHourSameDay && !keptUtcHours.includes(utcHour) && !candidateUtcHours.includes(utcHour)) {
        candidateUtcHours.push(utcHour);
      }
    }

    for (let i = candidateUtcHours.length - 1; i > 0; i -= 1) {
      const normalizedRandom = Math.min(LUMEN_TIME_CONSTANTS.RANDOM_UPPER_BOUND, Math.max(0, randomFn()));
      const j = Math.floor(normalizedRandom * (i + 1));
      const temp = candidateUtcHours[i];
      candidateUtcHours[i] = candidateUtcHours[j];
      candidateUtcHours[j] = temp;
    }

    const selectedHours = candidateUtcHours.slice(0, slotsNeeded);

    return {
      dailyMatchHours: [...keptUtcHours, ...selectedHours].sort((a, b) => a - b),
      localDate,
      resetDailyCounter: isNewLocalDay,
    };
  }
}
