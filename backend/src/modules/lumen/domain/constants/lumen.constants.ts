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
  FORMAT_RELATIONSHIP_GOAL: (goal: string) => `Aligned relationship goal: ${goal}`,
  FORMAT_SAME_CITY: (city: string) => `Both based in ${city}`,
  FORMAT_FALLBACK_ASSESSMENT: (candidateName: string, matchScore: number, anchorHighlight: string) =>
    `You and ${candidateName} share a ${Math.round(matchScore)}% mutual compatibility score, anchored by ${anchorHighlight.toLowerCase()}.`,
  FORMAT_FALLBACK_DRAFT: (candidateName: string, anchorHighlight: string) =>
    `Hi ${candidateName}, Lumen noticed we share ${anchorHighlight.toLowerCase()} — would love to connect and chat!`,
} as const;
