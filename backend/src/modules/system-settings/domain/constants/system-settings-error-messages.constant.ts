export const SYSTEM_SETTINGS_ERROR_MESSAGES = {
  SETTINGS_NOT_FOUND: 'System settings document not found.',
  VERSION_CONFLICT: 'System settings were modified by another administrator. Please reload and try again.',
  INVALID_PLATFORM_NAME: 'Platform name must be between 2 and 80 characters.',
  INVALID_SUPPORT_EMAIL: 'A valid support email address is required.',
  INVALID_URL_FORMAT: (field: string) => `${field} must be a valid HTTP or HTTPS URL.`,
  AT_LEAST_ONE_LOGIN_METHOD: 'At least one login method (Email or Google) must remain enabled.',
  SUBSCRIPTION_PURCHASE_REQUIRES_MASTER_SWITCH:
    'Subscription purchases cannot be enabled while subscriptions are disabled.',
  CREDIT_PURCHASE_REQUIRES_MASTER_SWITCH: 'Credit purchases cannot be enabled while priority credits are disabled.',
  INVALID_CREDIT_COST: 'Priority intro credit cost must be at least 1.',
  PREMIUM_QUOTA_LESS_THAN_FREE: 'Lumen premium daily quota must be greater than or equal to the free daily quota.',
  INVALID_NUMBER_RANGE: (field: string, min: number, max: number) => `${field} must be between ${min} and ${max}.`,
  INVALID_SLA_RESOLUTION_WINDOW: (priority: string) =>
    `SLA resolutionMinutes must be greater than firstResponseMinutes for ${priority}.`,
  INVALID_TEMPLATE_LENGTH: (field: string, max: number) => `${field} cannot exceed ${max} characters.`,
  INVALID_TEMPLATE_FIELD_LENGTH: (field: string, min: number, max: number) =>
    `${field} must be between ${min} and ${max} characters.`,
  INVALID_TEMPLATE_KEY: 'Template key must be 1 to 64 ASCII alphanumeric characters separated by single underscores.',
  INVALID_TEMPLATE_FLAG: (field: string) => `${field} must be a boolean.`,
  INVALID_TEMPLATE_ID: 'Template id must be a non-empty string.',
  INVALID_TEMPLATE_TIMESTAMP: (field: string) => `${field} must be a valid ISO-8601 timestamp string.`,
  INVALID_SETTINGS_VERSION: 'System settings version must be a valid SemVer string (MAJOR.MINOR.PATCH).',
  INVALID_LEGACY_VERSION_REVISION: 'Legacy system settings version must be a positive safe integer.',
  CONFLICTING_REVISION_TOKENS: 'expectedRevision and expectedVersion must match when both are provided.',
  MISSING_REVISION_TOKEN: 'expectedRevision is required.',
  MAINTENANCE_ACTIVE: 'Platform is currently undergoing maintenance. Please try again later.',
} as const;
