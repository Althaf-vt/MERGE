export const ADMIN_ACCOUNT_BOUNDS = {
    FULL_NAME_MIN_LENGTH: 2,
    FULL_NAME_MAX_LENGTH: 80,
    PASSWORD_MIN_LENGTH: 8,
    PASSWORD_MAX_LENGTH: 128,
    AVATAR_UPLOAD_FIELD: 'file',
    AVATAR_MAX_BYTES: 5 * 1024 * 1024,
    AVATAR_MAX_LABEL: '5 MB',
    AVATAR_ACCEPTED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'] as readonly string[],
    AVATAR_ACCEPT_ATTR: 'image/jpeg,image/png,image/webp',
} as const;
