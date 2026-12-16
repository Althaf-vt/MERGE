export const ADMIN_AUDIT_QUERY_LIMITS = {
  MIN_PAGE: 1,
  MAX_PAGE: Number.MAX_SAFE_INTEGER,
  MIN_LIMIT: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const ADMIN_AUDIT_DATE_VALIDATION = {
  ISO_DATE_OR_DATETIME_REGEX:
    /^(\d{4})-(\d{2})-(\d{2})(?:[Tt](\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(?:[Zz]|([+-])(\d{2}):?(\d{2})))?$/,
  MIN_MONTH: 1,
  MAX_MONTH: 12,
  MAX_HOUR: 23,
  MAX_MINUTE_OR_SECOND: 59,
} as const;

export const ADMIN_AUDIT_DETAILS_LIMITS = {
  MAX_STRING_LENGTH: 200,
  MAX_ARRAY_LENGTH: 25,
  MIN_PRINTABLE_CHAR_CODE: 32,
  DEL_CHAR_CODE: 127,
  TAB_CHAR_CODE: 9,
  LF_CHAR_CODE: 10,
  CR_CHAR_CODE: 13,
} as const;

export const ADMIN_SETTINGS_AUDIT_FIELDS = {
  OPTIMISTIC_LOCK_FIELDS: ['expectedRevision', 'expectedVersion'] as readonly string[],
} as const;

export const ADMIN_SETTINGS_AUDIT_SECTION = {
  GENERAL: 'GENERAL',
  AUTHENTICATION: 'AUTHENTICATION',
  MONETIZATION: 'MONETIZATION',
  AI_FEATURES: 'AI_FEATURES',
  MODERATION: 'MODERATION',
  SUPPORT: 'SUPPORT',
  NOTIFICATIONS: 'NOTIFICATIONS',
} as const;

export type AdminSettingsAuditSection =
  (typeof ADMIN_SETTINGS_AUDIT_SECTION)[keyof typeof ADMIN_SETTINGS_AUDIT_SECTION];

export const ADMIN_SUPPORT_AUDIT_CONSTANTS = {
  INTERNAL_VISIBILITY: 'INTERNAL_NOTE',
  OUTCOME_RESOLVED: 'RESOLVED',
  OUTCOME_RELEASED: 'RELEASED',
} as const;

export const ADMIN_AUDIT_SYSTEM_ACTOR = {
  ADMIN_ID: 'SYSTEM',
  ADMIN_NAME: 'System',
} as const;

export const ADMIN_AUDIT_ERROR_MESSAGES = {
  ADMIN_ID_REQUIRED: 'Admin ID is required to create an audit log.',
  INVALID_ACTION: (action: string) => `Invalid audit action: ${action}`,
  INVALID_RESOURCE_TYPE: (type: string) => `Invalid audit resource type: ${type}`,
  RESOURCE_ID_REQUIRED: 'Resource ID is required to create an audit log.',
  SCENARIO_ID_REQUIRED: 'Scenario ID is required to fetch activity history.',
  INVALID_PAGE: 'Page must be a positive safe integer.',
  INVALID_LIMIT: 'Limit must be a safe integer between 1 and 100.',
  INVALID_START_DATE: 'Start date must be a valid ISO-8601 date.',
  INVALID_END_DATE: 'End date must be a valid ISO-8601 date.',
  INVALID_DATE_RANGE: 'Start date must not be after end date.',
  INCOMPLETE_SUPPORT_INTAKE_EVENT: 'Incomplete support ticket intake audit event.',
} as const;
