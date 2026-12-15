import type { LumenRecommendationStatus } from '../types/lumen.types';

export const LUMEN_RECOMMENDATION_STATUS = {
    PENDING: 'PENDING',
    APPROVED_AND_SENT: 'APPROVED_AND_SENT',
    DISCARDED: 'DISCARDED',
    EXPIRED: 'EXPIRED',
} as const satisfies Record<LumenRecommendationStatus, LumenRecommendationStatus>;

export const LUMEN_STATUS_LABELS: Record<LumenRecommendationStatus, string> = {
    PENDING: 'Pending Review',
    APPROVED_AND_SENT: 'Approved & Sent',
    DISCARDED: 'Discarded',
    EXPIRED: 'Expired',
};

export interface LumenInboxTab {
    key: LumenRecommendationStatus;
    label: string;
}

export const LUMEN_INBOX_TABS: readonly LumenInboxTab[] = [
    { key: 'PENDING', label: 'Pending' },
    { key: 'APPROVED_AND_SENT', label: 'Sent' },
    { key: 'DISCARDED', label: 'Discarded' },
    { key: 'EXPIRED', label: 'Expired' },
];

export const LUMEN_PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
} as const;

export const LUMEN_VALIDATION = {
    MAX_EDITED_MESSAGE_LENGTH: 1000,
} as const;
