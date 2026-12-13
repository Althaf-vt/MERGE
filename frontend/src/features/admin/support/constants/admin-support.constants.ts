import type {
    AdminSupportQueueView,
    ClassificationStatus,
    SupportTopic,
    TicketPriority,
    TicketStatus,
} from '../types/admin-support.types';

export const ADMIN_SUPPORT_POLICY = {
    STAFF_PUBLIC_ALIAS: 'MERGE Support',
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_ATTACHMENTS_PER_MESSAGE: 5,
    MAX_ATTACHMENT_SIZE_BYTES: 10 * 1024 * 1024,
    MESSAGE_BODY_MAX_LENGTH: 5000,
    METRICS_DEFAULT_DAYS: 7,
} as const;

export const ADMIN_SUPPORT_QUEUE_TABS: ReadonlyArray<{
    key: AdminSupportQueueView;
    label: string;
}> = [
    { key: 'NEEDS_MANUAL_TRIAGE', label: 'Needs Triage' },
    { key: 'UNASSIGNED', label: 'Unassigned' },
    { key: 'ASSIGNED_ACTIVE', label: 'Assigned Active' },
    { key: 'WAITING_FOR_USER', label: 'Waiting for User' },
    { key: 'ESCALATED_SAFETY', label: 'Escalated Safety' },
    { key: 'SLA_DUE_OR_BREACHED', label: 'SLA Due / Breached' },
    { key: 'ALL', label: 'All Tickets' },
];

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    WAITING_FOR_USER: 'Waiting for User',
    WAITING_FOR_INTERNAL: 'Waiting Internal',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
    P0: 'P0 · Critical',
    P1: 'P1 · High',
    P2: 'P2 · Normal',
    P3: 'P3 · Low',
};

export const CLASSIFICATION_STATUS_LABELS: Record<ClassificationStatus, string> = {
    PENDING: 'Pending AI',
    CLASSIFIED: 'AI Classified',
    NEEDS_MANUAL_TRIAGE: 'Needs Triage',
    CONFIRMED: 'Confirmed',
};

export const SUPPORT_TOPIC_OPTIONS: ReadonlyArray<{ value: SupportTopic; label: string }> = [
    { value: 'ACCOUNT_ACCESS:LOGIN_LOCKOUT', label: 'Account · Login Lockout' },
    { value: 'ACCOUNT_ACCESS:PASSWORD_RESET', label: 'Account · Password Reset' },
    { value: 'ACCOUNT_ACCESS:EMAIL_OR_PROFILE', label: 'Account · Email or Profile' },
    { value: 'KYC_VERIFICATION:SUBMISSION_FAILED', label: 'KYC · Submission Failed' },
    { value: 'KYC_VERIFICATION:PENDING_REVIEW', label: 'KYC · Pending Review' },
    { value: 'KYC_VERIFICATION:REJECTION_APPEAL', label: 'KYC · Rejection Appeal' },
    { value: 'BILLING_PAYMENTS:PAYMENT_FAILED', label: 'Billing · Payment Failed' },
    { value: 'BILLING_PAYMENTS:SUBSCRIPTION_NOT_ACTIVE', label: 'Billing · Subscription Not Active' },
    { value: 'BILLING_PAYMENTS:CREDITS_MISSING', label: 'Billing · Credits Missing' },
    { value: 'BILLING_PAYMENTS:REFUND_OR_INVOICE', label: 'Billing · Refund or Invoice' },
    { value: 'SCENE_PARTNER:SESSION_ISSUE', label: 'Scene Partner · Session Issue' },
    { value: 'SCENE_PARTNER:FEEDBACK_OR_AUDIO', label: 'Scene Partner · Feedback or Audio' },
    { value: 'LUMEN_MATCHMAKING:QUOTA_OR_SCHEDULE', label: 'Lumen · Quota or Schedule' },
    { value: 'LUMEN_MATCHMAKING:MATCH_QUALITY', label: 'Lumen · Match Quality' },
    { value: 'SAFETY_AND_APPEALS:BAN_OR_SUSPENSION_APPEAL', label: 'Safety · Ban or Suspension Appeal' },
    { value: 'SAFETY_AND_APPEALS:THREAT_OR_HARASSMENT', label: 'Safety · Threat or Harassment' },
    { value: 'SAFETY_AND_APPEALS:ACCOUNT_TAKEOVER', label: 'Safety · Account Takeover' },
    { value: 'SAFETY_AND_APPEALS:URGENT_SAFETY', label: 'Safety · Urgent Safety' },
    { value: 'GENERAL_TECHNICAL:APP_BUG', label: 'General · App Bug' },
    { value: 'GENERAL_TECHNICAL:OTHER_INQUIRY', label: 'General · Other Inquiry' },
];
