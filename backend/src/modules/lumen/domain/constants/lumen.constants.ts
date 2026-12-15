export const LUMEN_POLICY = {
  WAKING_HOUR_START: 9,
  WAKING_HOUR_END: 22,
  UTC_HOUR_MIN: 0,
  UTC_HOUR_MAX: 23,
  DORMANT_USER_MAX_INACTIVE_DAYS: 30,
  MAX_PENDING_BACKLOG: 5,
  DISCOVERY_CANDIDATE_POOL_LIMIT: 25,
  MIN_MATCH_SCORE: 0,
  MAX_MATCH_SCORE: 100,
  RECOMMENDATION_CODE_PREFIX: 'MRG-LMN',
  DEFAULT_TIMEZONE: 'UTC',
  DEFAULT_EXPIRY_HOURS: 48,
  MAX_HIGHLIGHTS: 4,
  TIE_BREAK_SCORE_TOLERANCE: 5,
  FALLBACK_MODEL_LABEL: 'deterministic-fallback',
} as const;

export const LUMEN_TIME_CONSTANTS = {
  MINUTES_PER_HOUR: 60,
  MINUTES_PER_DAY: 1440,
  MS_PER_MINUTE: 60000,
  MS_PER_HOUR: 60 * 60 * 1000,
  MS_PER_DAY: 24 * 60 * 60 * 1000,
  INTL_LOCALE_ISO_DATE: 'en-CA',
  INTL_LOCALE_US: 'en-US',
  RANDOM_UPPER_BOUND: 0.999999999999,
} as const;

export const LUMEN_SCRUBBER_CONSTANTS = {
  MAX_BIO_LENGTH: 400,
  MAX_INTERESTS_IN_PROMPT: 8,
  MAX_TRAITS_IN_PROMPT: 8,
  MAX_LIST_ITEMS_IN_INSIGHTS: 4,
  MAX_SHARED_ITEMS_IN_HIGHLIGHT: 2,
  DEFAULT_FALLBACK_DISPLAY_NAME: 'your match',
  FALLBACK_HIGHLIGHT_DEFAULT: 'Compatible relationship values and mutual preferences',
  FALLBACK_REASON_VECTOR: 'Strong overall personality and preference compatibility',
  FALLBACK_ALIGNMENT_GENERAL: 'Core relationship intent',
  FORMAT_SHARED_INTERESTS: (items: string) => `Shared interests: ${items}`,
  FORMAT_SHARED_TRAITS: (items: string) => `Shared traits: ${items}`,
  FORMAT_RELATIONSHIP_GOAL: (goal: string) =>
    `Aligned relationship goal: ${goal.replace(/_/g, ' ').toLowerCase()}`,
  FORMAT_SAME_CITY: (city: string) => `Both based in ${city}`,
  FORMAT_FALLBACK_ASSESSMENT: (candidateName: string, matchScore: number, anchorHighlight: string) =>
    `You and ${candidateName} share a ${Math.round(matchScore)}% mutual compatibility score, anchored by ${anchorHighlight.toLowerCase()}.`,
  FORMAT_FALLBACK_DRAFT: (candidateName: string, _anchorHighlight: string) =>
    `Hey ${candidateName}! Your profile really stood out to me and it feels like we're looking for a similar connection. How's your week going?`,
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

export const LUMEN_ANALYTICS_CONSTANTS = {
  PERCENTAGE_BASE: 100,
  DECIMAL_PLACES: 1,
} as const;

export const LUMEN_APPLICATION_CONSTANTS = {
  RECOMMENDATION_CODE_RANDOM_BYTES: 3,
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
