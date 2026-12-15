import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_DASHBOARD_ERROR_MESSAGES,
  ADMIN_DASHBOARD_POLICY,
  ADMIN_DASHBOARD_TIMEFRAME_DAYS,
} from '../constants/admin-dashboard.constants';
import { DashboardDateRangeFilterInput, DashboardDateRangeProps } from '../interfaces/admin-dashboard-date-range.types';

function toUtcStartOfDay(date: Date): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      ADMIN_DASHBOARD_POLICY.UTC_DAY_START_UNIT,
      ADMIN_DASHBOARD_POLICY.UTC_DAY_START_UNIT,
      ADMIN_DASHBOARD_POLICY.UTC_DAY_START_UNIT,
      ADMIN_DASHBOARD_POLICY.UTC_DAY_START_UNIT,
    ),
  );
}

function toUtcEndOfDay(date: Date): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      ADMIN_DASHBOARD_POLICY.UTC_DAY_END_HOURS,
      ADMIN_DASHBOARD_POLICY.UTC_DAY_END_MINUTES,
      ADMIN_DASHBOARD_POLICY.UTC_DAY_END_SECONDS,
      ADMIN_DASHBOARD_POLICY.UTC_DAY_END_MS,
    ),
  );
}

function parseIsoDateOrThrow(raw: string): Date {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_DASHBOARD_ERROR_MESSAGES.INVALID_DATE_VALUE);
  }
  return parsed;
}

function computeInclusiveDays(startDate: Date, endDate: Date): number {
  const startDay = toUtcStartOfDay(startDate).getTime();
  const endDay = toUtcStartOfDay(endDate).getTime();
  return Math.max(
    ADMIN_DASHBOARD_POLICY.MIN_RANGE_DAYS,
    Math.floor((endDay - startDay) / ADMIN_DASHBOARD_POLICY.MS_PER_DAY) + ADMIN_DASHBOARD_POLICY.INCLUSIVE_DAY_OFFSET,
  );
}

/**
 * Value object representing a validated, policy-clamped UTC date range for admin dashboard queries.
 */
export class DashboardDateRange {
  private readonly _startDate: Date;
  private readonly _endDate: Date;
  private readonly _days: number;
  private readonly _timeframe: string;

  private constructor(props: DashboardDateRangeProps) {
    this._startDate = new Date(props.startDate.getTime());
    this._endDate = new Date(props.endDate.getTime());
    this._days = props.days;
    this._timeframe = props.timeframe;
  }

  public static fromFilter(input?: DashboardDateRangeFilterInput, now: Date = new Date()): DashboardDateRange {
    const selectedTimeframe = input?.timeframe ?? ADMIN_DASHBOARD_POLICY.DEFAULT_TIMEFRAME;
    const presetDays = ADMIN_DASHBOARD_TIMEFRAME_DAYS[selectedTimeframe];
    const presetLookbackDays = presetDays - ADMIN_DASHBOARD_POLICY.INCLUSIVE_DAY_OFFSET;

    if (!input?.from && !input?.to) {
      const endDate = new Date(now.getTime());
      const startDate = toUtcStartOfDay(
        new Date(endDate.getTime() - presetLookbackDays * ADMIN_DASHBOARD_POLICY.MS_PER_DAY),
      );
      return new DashboardDateRange({ startDate, endDate, days: presetDays, timeframe: selectedTimeframe });
    }

    const endDate = input.to ? toUtcEndOfDay(parseIsoDateOrThrow(input.to)) : new Date(now.getTime());
    let startDate = input.from
      ? toUtcStartOfDay(parseIsoDateOrThrow(input.from))
      : toUtcStartOfDay(new Date(endDate.getTime() - presetLookbackDays * ADMIN_DASHBOARD_POLICY.MS_PER_DAY));

    if (startDate.getTime() > endDate.getTime()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_DASHBOARD_ERROR_MESSAGES.INVALID_DATE_RANGE);
    }

    let days = computeInclusiveDays(startDate, endDate);
    if (days > ADMIN_DASHBOARD_POLICY.MAX_RANGE_DAYS) {
      const maxLookbackDays = ADMIN_DASHBOARD_POLICY.MAX_RANGE_DAYS - ADMIN_DASHBOARD_POLICY.INCLUSIVE_DAY_OFFSET;
      startDate = toUtcStartOfDay(new Date(endDate.getTime() - maxLookbackDays * ADMIN_DASHBOARD_POLICY.MS_PER_DAY));
      days = ADMIN_DASHBOARD_POLICY.MAX_RANGE_DAYS;
    }

    return new DashboardDateRange({
      startDate,
      endDate,
      days,
      timeframe: ADMIN_DASHBOARD_POLICY.CUSTOM_TIMEFRAME_LABEL,
    });
  }

  public get startDate(): Date {
    return new Date(this._startDate.getTime());
  }

  public get endDate(): Date {
    return new Date(this._endDate.getTime());
  }

  public get days(): number {
    return this._days;
  }

  public get timeframe(): string {
    return this._timeframe;
  }

  public equals(other: DashboardDateRange): boolean {
    return (
      this._startDate.getTime() === other._startDate.getTime() &&
      this._endDate.getTime() === other._endDate.getTime() &&
      this._days === other._days &&
      this._timeframe === other._timeframe
    );
  }
}
