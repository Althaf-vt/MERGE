import type { LumenActivityEventType } from '../types/admin-lumen.types';

export type AdminLumenTabKey = 'ANALYTICS' | 'RECOMMENDATIONS' | 'ACTIVITY' | 'CONFIG';

export interface AdminLumenTab {
    key: AdminLumenTabKey;
    label: string;
}

export const ADMIN_LUMEN_TABS: readonly AdminLumenTab[] = [
    { key: 'ANALYTICS', label: 'Analytics' },
    { key: 'RECOMMENDATIONS', label: 'Recommendations' },
    { key: 'ACTIVITY', label: 'Activity Log' },
    { key: 'CONFIG', label: 'AI Policy Config' },
];

export const LUMEN_ACTIVITY_EVENT_LABELS: Record<LumenActivityEventType, string> = {
    SCHEDULE_RECONCILED: 'Schedule Reconciled',
    GENERATED: 'Generated',
    AI_FALLBACK_USED: 'AI Fallback Used',
    NO_ELIGIBLE_CANDIDATE: 'No Eligible Candidate',
    SKIPPED_BACKLOG: 'Skipped (Backlog Full)',
    APPROVED: 'Approved',
    DISCARDED: 'Discarded',
    EXPIRED: 'Expired',
};

export const ADMIN_LUMEN_PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
} as const;
