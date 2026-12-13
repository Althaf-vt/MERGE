import type { AttachmentScanStatus, TicketCategory, TicketStatus } from '../types/support.types';

export const SUPPORT_POLICY = {
    STAFF_PUBLIC_ALIAS: 'MERGE Support',
    SUBJECT_MAX_LENGTH: 200,
    DESCRIPTION_MAX_LENGTH: 5000,
    MESSAGE_BODY_MAX_LENGTH: 5000,
    MAX_ATTACHMENTS_PER_MESSAGE: 5,
    MAX_ATTACHMENT_SIZE_BYTES: 5 * 1024 * 1024,
    ALLOWED_ATTACHMENT_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const,
    REOPEN_WINDOW_DAYS: 7,
    APPEAL_OTP_LENGTH: 6,
} as const;

export const SUPPORT_PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 100,
} as const;

export const SUPPORT_HEADERS = {
    IDEMPOTENCY_KEY: 'Idempotency-Key',
    APPEAL_TOKEN: 'X-Appeal-Token',
} as const;

export const SUPPORT_APPEAL_QUERY_PARAMS = {
    TICKET_CODE: 'ticketCode',
    TOKEN: 'token',
} as const;

export const SUPPORT_SESSION_STORAGE_PREFIX = 'merge_support_appeal_token_';

export const SUPPORT_TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    WAITING_FOR_USER: 'Waiting for Your Reply',
    WAITING_FOR_INTERNAL: 'Under Review',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
};

export const SUPPORT_TICKET_CATEGORY_LABELS: Record<TicketCategory, string> = {
    ACCOUNT_ACCESS: 'Account & Access',
    KYC_VERIFICATION: 'Identity Verification (KYC)',
    BILLING_PAYMENTS: 'Billing & Payments',
    SCENE_PARTNER: 'Scene Partner',
    LUMEN_MATCHMAKING: 'Discovery & Matchmaking',
    SAFETY_AND_APPEALS: 'Safety & Appeals',
    GENERAL_TECHNICAL: 'General & Technical',
};

export const SUPPORT_TICKET_CATEGORY_OPTIONS: ReadonlyArray<{ value: TicketCategory; label: string }> = [
    { value: 'ACCOUNT_ACCESS', label: SUPPORT_TICKET_CATEGORY_LABELS.ACCOUNT_ACCESS },
    { value: 'KYC_VERIFICATION', label: SUPPORT_TICKET_CATEGORY_LABELS.KYC_VERIFICATION },
    { value: 'BILLING_PAYMENTS', label: SUPPORT_TICKET_CATEGORY_LABELS.BILLING_PAYMENTS },
    { value: 'SCENE_PARTNER', label: SUPPORT_TICKET_CATEGORY_LABELS.SCENE_PARTNER },
    { value: 'LUMEN_MATCHMAKING', label: SUPPORT_TICKET_CATEGORY_LABELS.LUMEN_MATCHMAKING },
    { value: 'SAFETY_AND_APPEALS', label: SUPPORT_TICKET_CATEGORY_LABELS.SAFETY_AND_APPEALS },
    { value: 'GENERAL_TECHNICAL', label: SUPPORT_TICKET_CATEGORY_LABELS.GENERAL_TECHNICAL },
];

export const SUPPORT_ATTACHMENT_SCAN_STATUS_LABELS: Record<AttachmentScanStatus, string> = {
    PENDING: 'Scanning',
    CLEAN: 'Verified',
    QUARANTINED: 'Blocked',
};
