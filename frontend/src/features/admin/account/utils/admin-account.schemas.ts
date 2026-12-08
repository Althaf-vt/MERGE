import { z } from 'zod';
import { ADMIN_ACCOUNT_BOUNDS } from '../constants/admin-account.constants';
import type { ChangeAdminPasswordPayload, UpdateAdminProfilePayload } from '../types/admin-account.types';

export const updateAdminProfileSchema: z.ZodType<UpdateAdminProfilePayload> = z.object({
    fullName: z
        .string()
        .trim()
        .min(
            ADMIN_ACCOUNT_BOUNDS.FULL_NAME_MIN_LENGTH,
            `Full name must be at least ${ADMIN_ACCOUNT_BOUNDS.FULL_NAME_MIN_LENGTH} characters.`,
        )
        .max(
            ADMIN_ACCOUNT_BOUNDS.FULL_NAME_MAX_LENGTH,
            `Full name cannot exceed ${ADMIN_ACCOUNT_BOUNDS.FULL_NAME_MAX_LENGTH} characters.`,
        ),
});

export const changeAdminPasswordSchema: z.ZodType<ChangeAdminPasswordPayload> = z
    .object({
        currentPassword: z.string().min(1, 'Current password is required.'),
        newPassword: z
            .string()
            .min(
                ADMIN_ACCOUNT_BOUNDS.PASSWORD_MIN_LENGTH,
                `New password must be at least ${ADMIN_ACCOUNT_BOUNDS.PASSWORD_MIN_LENGTH} characters.`,
            )
            .max(
                ADMIN_ACCOUNT_BOUNDS.PASSWORD_MAX_LENGTH,
                `New password cannot exceed ${ADMIN_ACCOUNT_BOUNDS.PASSWORD_MAX_LENGTH} characters.`,
            )
            .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
            .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
            .regex(/[0-9]/, 'Password must include at least one number.')
            .regex(/[^A-Za-z0-9]/, 'Password must include at least one special character.'),
        confirmPassword: z.string().min(1, 'Please confirm your new password.'),
        revokeOtherSessions: z.boolean(),
    })
    .superRefine((data, ctx) => {
        if (data.newPassword !== data.confirmPassword) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'Passwords do not match.',
                path: ['confirmPassword'],
            });
        }
        if (data.currentPassword && data.newPassword === data.currentPassword) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: 'New password must be different from your current password.',
                path: ['newPassword'],
            });
        }
    });

export const validateAvatarFile = (file: File): string | null => {
    if (!ADMIN_ACCOUNT_BOUNDS.AVATAR_ACCEPTED_MIME_TYPES.includes(file.type)) {
        return 'Invalid file format. Only JPEG, PNG, and WebP images are supported.';
    }
    if (file.size > ADMIN_ACCOUNT_BOUNDS.AVATAR_MAX_BYTES) {
        return `Image exceeds the maximum allowed size of ${ADMIN_ACCOUNT_BOUNDS.AVATAR_MAX_LABEL}.`;
    }
    return null;
};

export const formatAdminUserAgent = (deviceInfo: string): string => {
    const raw = deviceInfo?.trim() || '';
    if (!raw) return 'Unknown Device';

    let browser = 'Browser';
    if (/Edg\//i.test(raw)) browser = 'Edge';
    else if (/OPR\/|Opera/i.test(raw)) browser = 'Opera';
    else if (/Chrome\//i.test(raw)) browser = 'Chrome';
    else if (/Firefox\//i.test(raw)) browser = 'Firefox';
    else if (/Safari\//i.test(raw)) browser = 'Safari';
    else if (/PostmanRuntime/i.test(raw)) return 'Postman API Client';
    else if (/curl\//i.test(raw)) return 'cURL Client';

    let os = '';
    if (/Windows NT/i.test(raw)) os = 'Windows';
    else if (/Mac OS X|Macintosh/i.test(raw)) os = 'macOS';
    else if (/Android/i.test(raw)) os = 'Android';
    else if (/iPhone|iPad|iOS/i.test(raw)) os = 'iOS';
    else if (/Linux/i.test(raw)) os = 'Linux';

    if (browser === 'Browser' && !os) {
        return raw.length > 48 ? `${raw.slice(0, 48)}...` : raw;
    }
    return os ? `${browser} on ${os}` : browser;
};

export const formatAccountTimestamp = (iso: string | null, fallback = 'Unknown'): string => {
    if (!iso) return fallback;
    const date = new Date(iso);
    if (isNaN(date.getTime())) return fallback;
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};
