import type { AdminDashboardTimeframe } from '../types/admin-dashboard.types';

export const ADMIN_DASHBOARD_TIMEFRAME_OPTIONS: readonly {
    value: AdminDashboardTimeframe;
    label: string;
}[] = [
    { value: '7d', label: '7D' },
    { value: '14d', label: '14D' },
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
];

export const ADMIN_DASHBOARD_DEFAULT_TIMEFRAME: AdminDashboardTimeframe = '30d';
export const ADMIN_DASHBOARD_MAX_RANGE_DAYS = 90;
