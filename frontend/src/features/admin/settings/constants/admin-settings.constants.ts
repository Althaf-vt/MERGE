import type { AdminSettingsTabMeta, NotificationTemplateKey, SupportSlaPriority } from '../types/admin-settings.types';

export const ADMIN_SETTINGS_BOUNDS = {
    PLATFORM_NAME_MIN_LENGTH: 2,
    PLATFORM_NAME_MAX_LENGTH: 80,
    DESCRIPTION_MAX_LENGTH: 500,
    MAINTENANCE_MESSAGE_MAX_LENGTH: 500,
    SESSION_TIMEOUT_DAYS_MIN: 1,
    SESSION_TIMEOUT_DAYS_MAX: 90,
    MAX_FAILED_LOGINS_MIN: 3,
    MAX_FAILED_LOGINS_MAX: 15,
    LOCKOUT_MINUTES_MIN: 5,
    LOCKOUT_MINUTES_MAX: 1440,
    VERIFICATION_EXPIRY_HOURS_MIN: 1,
    VERIFICATION_EXPIRY_HOURS_MAX: 168,
    PRIORITY_CREDIT_COST_MIN: 1,
    LUMEN_FREE_QUOTA_MIN: 0,
    LUMEN_FREE_QUOTA_MAX: 5,
    LUMEN_PREMIUM_QUOTA_MIN: 1,
    LUMEN_PREMIUM_QUOTA_MAX: 20,
    LUMEN_EXPIRY_HOURS_MIN: 12,
    LUMEN_EXPIRY_HOURS_MAX: 168,
    LUMEN_BACKLOG_MIN: 1,
    LUMEN_BACKLOG_MAX: 20,
    SCENE_PARTNER_DURATION_MIN: 5,
    SCENE_PARTNER_DURATION_MAX: 60,
    TOXICITY_THRESHOLD_MIN: 0.5,
    TOXICITY_THRESHOLD_MAX: 0.95,
    SUPPORT_MAX_TICKETS_MIN: 1,
    SUPPORT_MAX_TICKETS_MAX: 50,
    SUPPORT_AUTO_RESOLVE_DAYS_MIN: 1,
    SUPPORT_AUTO_RESOLVE_DAYS_MAX: 30,
    SUPPORT_AUTO_CLOSE_DAYS_MIN: 1,
    SUPPORT_AUTO_CLOSE_DAYS_MAX: 30,
    SLA_MINUTES_MIN: 1,
    INACTIVE_PROMPT_DAYS_MIN: 3,
    INACTIVE_PROMPT_DAYS_MAX: 90,
    TEMPLATE_SUBJECT_MAX_LENGTH: 120,
    TEMPLATE_BODY_MAX_LENGTH: 2000,
} as const;

export const ADMIN_SETTINGS_TABS: readonly AdminSettingsTabMeta[] = [
    {
        id: 'general',
        label: 'General & Maintenance',
        description: 'Platform branding, legal links, contact channels, and maintenance mode.',
    },
    {
        id: 'authentication',
        label: 'Authentication & Security',
        description: 'Registration access, login providers, session lifetime, and lockout policy.',
    },
    {
        id: 'monetization',
        label: 'Monetization & Credits',
        description: 'Subscription access, priority intro credits, and checkout switches.',
    },
    {
        id: 'aiFeatures',
        label: 'AI Features',
        description: 'Lumen matchmaking quotas and Scene Partner rehearsal controls.',
    },
    {
        id: 'moderation',
        label: 'Content Moderation',
        description: 'Sentinel AI screening toggle and toxicity flagging sensitivity.',
    },
    {
        id: 'support',
        label: 'Support & SLA',
        description: 'Agent ticket capacity, P0–P3 SLA windows, and ticket lifecycle automation.',
    },
    {
        id: 'notifications',
        label: 'Notifications & Templates',
        description: 'Channel delivery switches, inactivity triggers, and message copy templates.',
    },
] as const;

export const SUPPORT_PRIORITY_ORDER: readonly SupportSlaPriority[] = ['P0', 'P1', 'P2', 'P3'] as const;

export const SUPPORT_PRIORITY_META: Record<SupportSlaPriority, { label: string; hint: string }> = {
    P0: { label: 'P0 · Critical', hint: 'Safety escalations and severe outages' },
    P1: { label: 'P1 · High', hint: 'Payment blocks and verification failures' },
    P2: { label: 'P2 · Standard', hint: 'General account and matching inquiries' },
    P3: { label: 'P3 · Low', hint: 'Feedback requests and minor UI issues' },
};

export const NOTIFICATION_TEMPLATE_ORDER: readonly NotificationTemplateKey[] = [
    'lumenMatchAlert',
    'subscriptionExpiry',
    'inactivityReminder',
    'maintenanceNotice',
] as const;

export const NOTIFICATION_TEMPLATE_META: Record<NotificationTemplateKey, { label: string; description: string }> = {
    lumenMatchAlert: {
        label: 'Lumen Match Alert',
        description: 'Sent when Lumen prepares new curated recommendations.',
    },
    subscriptionExpiry: {
        label: 'Subscription Expiry Warning',
        description: 'Sent prior to a subscription expiration or renewal failure.',
    },
    inactivityReminder: {
        label: 'Inactivity Reminder',
        description: 'Sent after a member remains inactive for the configured threshold.',
    },
    maintenanceNotice: {
        label: 'Maintenance Notice',
        description: 'Displayed when scheduled platform maintenance is announced.',
    },
};
