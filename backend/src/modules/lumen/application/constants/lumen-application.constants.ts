export const LUMEN_APPLICATION_CONSTANTS = {
  MS_PER_DAY: 24 * 60 * 60 * 1000,
  MS_PER_HOUR: 60 * 60 * 1000,
  RECOMMENDATION_CODE_RANDOM_BYTES: 3,
  OUTCOME_REASONS: {
    GLOBALLY_DISABLED: 'lumen-globally-disabled',
    USER_NOT_ELIGIBLE: 'user-not-eligible',
    USER_DORMANT: 'user-dormant',
    DAILY_QUOTA_REACHED: 'daily-quota-reached',
    PENDING_BACKLOG_FULL: 'pending-backlog-full',
    SLOT_ALREADY_CLAIMED: 'slot-already-claimed',
    NO_ELIGIBLE_CANDIDATE: 'no-eligible-candidate',
    PROFILE_UNAVAILABLE: 'profile-unavailable',
    GENERATED: 'generated',
  },
} as const;
