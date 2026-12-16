import { z } from 'zod';
import {
    ADMIN_SETTINGS_BOUNDS,
    CORE_NOTIFICATION_TEMPLATE_KEYS,
    NOTIFICATION_TEMPLATE_KEY_REGEX,
} from '../constants/admin-settings.constants';
import type {
    AiFeaturesSettingsDto,
    AuthSettingsDto,
    GeneralSettingsDto,
    ModerationSettingsDto,
    MonetizationSettingsDto,
    NotificationSettingsDto,
    NotificationTemplateEditableDto,
    SupportSettingsDto,
} from '../types/admin-settings.types';

const optionalHttpUrlSchema = (fieldLabel: string) =>
    z
        .string()
        .trim()
        .refine(
            (val) => {
                if (!val) return true;
                try {
                    const parsed = new URL(val);
                    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
                } catch {
                    return false;
                }
            },
            { message: `${fieldLabel} must be a valid http:// or https:// URL.` },
        );

const boundedInt = (min: number, max: number | undefined, fieldLabel: string) => {
    const base = z.coerce
        .number()
        .int(`${fieldLabel} must be a whole number.`)
        .min(min, `${fieldLabel} must be at least ${min}.`);
    return max !== undefined ? base.max(max, `${fieldLabel} cannot exceed ${max}.`) : base;
};

export const generalSettingsSchema: z.ZodType<GeneralSettingsDto> = z.object({
    platformName: z
        .string()
        .trim()
        .min(
            ADMIN_SETTINGS_BOUNDS.PLATFORM_NAME_MIN_LENGTH,
            `Platform name must be at least ${ADMIN_SETTINGS_BOUNDS.PLATFORM_NAME_MIN_LENGTH} characters.`,
        )
        .max(
            ADMIN_SETTINGS_BOUNDS.PLATFORM_NAME_MAX_LENGTH,
            `Platform name cannot exceed ${ADMIN_SETTINGS_BOUNDS.PLATFORM_NAME_MAX_LENGTH} characters.`,
        ),
    platformDescription: z
        .string()
        .trim()
        .max(
            ADMIN_SETTINGS_BOUNDS.DESCRIPTION_MAX_LENGTH,
            `Description cannot exceed ${ADMIN_SETTINGS_BOUNDS.DESCRIPTION_MAX_LENGTH} characters.`,
        ),
    supportEmail: z.string().trim().email('Support email must be a valid email address.'),
    logoUrl: optionalHttpUrlSchema('Logo URL'),
    faviconUrl: optionalHttpUrlSchema('Favicon URL'),
    maintenanceMode: z.boolean(),
    maintenanceMessage: z
        .string()
        .trim()
        .max(
            ADMIN_SETTINGS_BOUNDS.MAINTENANCE_MESSAGE_MAX_LENGTH,
            `Maintenance message cannot exceed ${ADMIN_SETTINGS_BOUNDS.MAINTENANCE_MESSAGE_MAX_LENGTH} characters.`,
        ),
    helpCenterUrl: optionalHttpUrlSchema('Help Center URL'),
    privacyPolicyUrl: optionalHttpUrlSchema('Privacy Policy URL'),
    termsOfServiceUrl: optionalHttpUrlSchema('Terms of Service URL'),
    contactPhone: z.string().trim(),
    contactAddress: z.string().trim(),
});

export const authSettingsSchema: z.ZodType<AuthSettingsDto> = z
    .object({
        allowRegistrations: z.boolean(),
        requireEmailVerification: z.boolean(),
        requireProfileCompletion: z.boolean(),
        enableEmailLogin: z.boolean(),
        enableGoogleLogin: z.boolean(),
        sessionTimeoutDays: boundedInt(
            ADMIN_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MIN,
            ADMIN_SETTINGS_BOUNDS.SESSION_TIMEOUT_DAYS_MAX,
            'Session timeout',
        ),
        maxFailedLoginAttempts: boundedInt(
            ADMIN_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MIN,
            ADMIN_SETTINGS_BOUNDS.MAX_FAILED_LOGINS_MAX,
            'Max failed login attempts',
        ),
        lockoutDurationMinutes: boundedInt(
            ADMIN_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MIN,
            ADMIN_SETTINGS_BOUNDS.LOCKOUT_MINUTES_MAX,
            'Lockout duration',
        ),
        verificationLinkExpiryHours: boundedInt(
            ADMIN_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MIN,
            ADMIN_SETTINGS_BOUNDS.VERIFICATION_EXPIRY_HOURS_MAX,
            'Verification link expiry',
        ),
    })
    .refine((data) => data.enableEmailLogin || data.enableGoogleLogin, {
        message: 'At least one login method (Email or Google) must remain enabled.',
        path: ['enableEmailLogin'],
    });

export const monetizationSettingsSchema: z.ZodType<MonetizationSettingsDto> = z
    .object({
        subscriptionsEnabled: z.boolean(),
        priorityCreditsEnabled: z.boolean(),
        priorityIntroCreditCost: boundedInt(
            ADMIN_SETTINGS_BOUNDS.PRIORITY_CREDIT_COST_MIN,
            undefined,
            'Priority intro credit cost',
        ),
        allowSubscriptionPurchases: z.boolean(),
        allowCreditPurchases: z.boolean(),
    })
    .superRefine((data, ctx) => {
        if (!data.subscriptionsEnabled && data.allowSubscriptionPurchases) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Subscription purchases require Subscriptions to be enabled.',
                path: ['allowSubscriptionPurchases'],
            });
        }
        if (!data.priorityCreditsEnabled && data.allowCreditPurchases) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Credit purchases require Priority Credits to be enabled.',
                path: ['allowCreditPurchases'],
            });
        }
    });

export const aiFeaturesSettingsSchema: z.ZodType<AiFeaturesSettingsDto> = z
    .object({
        lumenEnabled: z.boolean(),
        lumenDraftGenerationEnabled: z.boolean(),
        lumenFreeDailyQuota: boundedInt(
            ADMIN_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MIN,
            ADMIN_SETTINGS_BOUNDS.LUMEN_FREE_QUOTA_MAX,
            'Free daily quota',
        ),
        lumenPremiumDailyQuota: boundedInt(
            ADMIN_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MIN,
            ADMIN_SETTINGS_BOUNDS.LUMEN_PREMIUM_QUOTA_MAX,
            'Premium daily quota',
        ),
        lumenRecommendationExpiryHours: boundedInt(
            ADMIN_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MIN,
            ADMIN_SETTINGS_BOUNDS.LUMEN_EXPIRY_HOURS_MAX,
            'Recommendation expiry',
        ),
        lumenMaxPendingBacklog: boundedInt(
            ADMIN_SETTINGS_BOUNDS.LUMEN_BACKLOG_MIN,
            ADMIN_SETTINGS_BOUNDS.LUMEN_BACKLOG_MAX,
            'Max pending backlog',
        ),
        scenePartnerEnabled: z.boolean(),
        coachingModeEnabled: z.boolean(),
        allowGenericSimulation: z.boolean(),
        allowMatchBasedSimulation: z.boolean(),
        maxSessionDurationMinutes: boundedInt(
            ADMIN_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MIN,
            ADMIN_SETTINGS_BOUNDS.SCENE_PARTNER_DURATION_MAX,
            'Max session duration',
        ),
    })
    .refine((data) => data.lumenPremiumDailyQuota >= data.lumenFreeDailyQuota, {
        message: 'Premium daily quota cannot be less than free daily quota.',
        path: ['lumenPremiumDailyQuota'],
    });

export const moderationSettingsSchema: z.ZodType<ModerationSettingsDto> = z.object({
    sentinelEnabled: z.boolean(),
    toxicityThreshold: z.coerce
        .number()
        .min(
            ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MIN,
            `Toxicity threshold must be at least ${ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MIN}.`,
        )
        .max(
            ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MAX,
            `Toxicity threshold cannot exceed ${ADMIN_SETTINGS_BOUNDS.TOXICITY_THRESHOLD_MAX}.`,
        ),
});

const slaWindowSchema = z
    .object({
        firstResponseMinutes: boundedInt(ADMIN_SETTINGS_BOUNDS.SLA_MINUTES_MIN, undefined, 'First response minutes'),
        resolutionMinutes: boundedInt(ADMIN_SETTINGS_BOUNDS.SLA_MINUTES_MIN, undefined, 'Resolution minutes'),
    })
    .refine((window) => window.resolutionMinutes > window.firstResponseMinutes, {
        message: 'Resolution time must exceed first response time.',
        path: ['resolutionMinutes'],
    });

export const supportSettingsSchema: z.ZodType<SupportSettingsDto> = z.object({
    supportMaxActiveTicketsPerAdmin: boundedInt(
        ADMIN_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MIN,
        ADMIN_SETTINGS_BOUNDS.SUPPORT_MAX_TICKETS_MAX,
        'Max active tickets per admin',
    ),
    supportSlaDefaults: z.object({
        P0: slaWindowSchema,
        P1: slaWindowSchema,
        P2: slaWindowSchema,
        P3: slaWindowSchema,
    }),
    supportWaitingForUserAutoResolveDays: boundedInt(
        ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MIN,
        ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_RESOLVE_DAYS_MAX,
        'Waiting-for-user auto-resolve days',
    ),
    supportResolvedAutoCloseDays: boundedInt(
        ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MIN,
        ADMIN_SETTINGS_BOUNDS.SUPPORT_AUTO_CLOSE_DAYS_MAX,
        'Resolved auto-close days',
    ),
});

const notificationTemplateEditableShape = {
    key: z
        .string()
        .trim()
        .min(ADMIN_SETTINGS_BOUNDS.TEMPLATE_KEY_MIN_LENGTH, 'Template key is required.')
        .max(
            ADMIN_SETTINGS_BOUNDS.TEMPLATE_KEY_MAX_LENGTH,
            `Template key cannot exceed ${ADMIN_SETTINGS_BOUNDS.TEMPLATE_KEY_MAX_LENGTH} characters.`,
        )
        .regex(
            NOTIFICATION_TEMPLATE_KEY_REGEX,
            'Template key must use ASCII alphanumeric segments separated by single underscores.',
        ),
    name: z
        .string()
        .trim()
        .min(ADMIN_SETTINGS_BOUNDS.TEMPLATE_NAME_MIN_LENGTH, 'Template name is required.')
        .max(
            ADMIN_SETTINGS_BOUNDS.TEMPLATE_NAME_MAX_LENGTH,
            `Template name cannot exceed ${ADMIN_SETTINGS_BOUNDS.TEMPLATE_NAME_MAX_LENGTH} characters.`,
        ),
    description: z
        .string()
        .trim()
        .max(
            ADMIN_SETTINGS_BOUNDS.TEMPLATE_DESC_MAX_LENGTH,
            `Description cannot exceed ${ADMIN_SETTINGS_BOUNDS.TEMPLATE_DESC_MAX_LENGTH} characters.`,
        ),
    subject: z
        .string()
        .trim()
        .min(1, 'Subject is required.')
        .max(
            ADMIN_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH,
            `Subject cannot exceed ${ADMIN_SETTINGS_BOUNDS.TEMPLATE_SUBJECT_MAX_LENGTH} characters.`,
        ),
    body: z
        .string()
        .trim()
        .min(1, 'Template body is required.')
        .max(
            ADMIN_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH,
            `Body cannot exceed ${ADMIN_SETTINGS_BOUNDS.TEMPLATE_BODY_MAX_LENGTH} characters.`,
        ),
    isEnabled: z.boolean(),
};

export const notificationTemplateFormSchema: z.ZodType<NotificationTemplateEditableDto> = z.object(
    notificationTemplateEditableShape,
);

const notificationTemplateRecordSchema = z.object({
    id: z.string(),
    ...notificationTemplateEditableShape,
    isCore: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const notificationSettingsSchema: z.ZodType<NotificationSettingsDto> = z.object({
    pushNotificationsEnabled: z.boolean(),
    emailNotificationsEnabled: z.boolean(),
    recommendationRemindersEnabled: z.boolean(),
    subscriptionExpiryWarningsEnabled: z.boolean(),
    inactiveUserPromptDays: boundedInt(
        ADMIN_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MIN,
        ADMIN_SETTINGS_BOUNDS.INACTIVE_PROMPT_DAYS_MAX,
        'Inactive user prompt days',
    ),
    templates: z
        .array(notificationTemplateRecordSchema)
        .min(CORE_NOTIFICATION_TEMPLATE_KEYS.length, 'Core notification templates must remain present.'),
});
