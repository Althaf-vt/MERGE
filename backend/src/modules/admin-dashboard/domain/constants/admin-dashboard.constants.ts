import { AdminDashboardTimeframe } from '../enums/admin-dashboard-timeframe.enum';

export const ADMIN_DASHBOARD_QUERY_DEFAULTS = {
  COUNT_ONLY_PAGE: 1,
  COUNT_ONLY_LIMIT: 1,
} as const;

export const ADMIN_DASHBOARD_POLICY = {
  DEFAULT_TIMEFRAME: AdminDashboardTimeframe.THIRTY_DAYS,
  CUSTOM_TIMEFRAME_LABEL: 'custom',
  MAX_RANGE_DAYS: 90,
  MIN_RANGE_DAYS: 1,
  INCLUSIVE_DAY_OFFSET: 1,
  MS_PER_DAY: 86_400_000,
  UTC_DAY_START_UNIT: 0,
  UTC_DAY_END_HOURS: 23,
  UTC_DAY_END_MINUTES: 59,
  UTC_DAY_END_SECONDS: 59,
  UTC_DAY_END_MS: 999,
} as const;

export const ADMIN_DASHBOARD_TIMEFRAME_DAYS: Record<AdminDashboardTimeframe, number> = {
  [AdminDashboardTimeframe.SEVEN_DAYS]: 7,
  [AdminDashboardTimeframe.FOURTEEN_DAYS]: 14,
  [AdminDashboardTimeframe.THIRTY_DAYS]: 30,
  [AdminDashboardTimeframe.NINETY_DAYS]: 90,
};

export const ADMIN_DASHBOARD_ERROR_MESSAGES = {
  INVALID_DATE_RANGE: 'Start date must be on or before end date.',
  INVALID_DATE_VALUE: 'Invalid date value provided for dashboard filter.',
} as const;
