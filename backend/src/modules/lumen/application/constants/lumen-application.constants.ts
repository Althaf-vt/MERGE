export const LUMEN_APPLICATION_CONSTANTS = {
  RECOMMENDATION_CODE_RANDOM_BYTES: 3,
  MONGO_DUPLICATE_KEY_ERROR_CODE: 11000,
  UTC_DATE_SLICE_END_INDEX: 10,
  OUTCOME_REASONS: {
    GLOBALLY_DISABLED: 'lumen-globally-disabled',
    USER_NOT_ELIGIBLE: 'user-not-eligible',
    USER_DORMANT: 'user-dormant',
    DAILY_QUOTA_REACHED: 'daily-quota-reached',
    PENDING_BACKLOG_FULL: 'pending-backlog-full',
    SLOT_ALREADY_CLAIMED: 'slot-already-claimed',
    NO_ELIGIBLE_CANDIDATE: 'no-eligible-candidate',
    PROFILE_UNAVAILABLE: 'profile-unavailable',
    DUPLICATE_CANDIDATE: 'duplicate-candidate',
    GENERATED: 'generated',
  },
} as const;

export const LUMEN_PAGINATION_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MIN_LIMIT: 1,
  MAX_LIMIT: 50,
} as const;

export const LUMEN_DTO_VALIDATION = {
  MAX_EDITED_MESSAGE_LENGTH: 1000,
} as const;
