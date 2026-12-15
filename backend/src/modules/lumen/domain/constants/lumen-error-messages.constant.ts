import { LUMEN_POLICY } from './lumen.constants';

export const LUMEN_ERROR_MESSAGES = {
  USER_ID_REQUIRED: 'User ID is required for Lumen recommendation.',
  CANDIDATE_ID_REQUIRED: 'Candidate ID is required for Lumen recommendation.',
  SELF_RECOMMENDATION_FORBIDDEN: 'Lumen cannot recommend a user to themselves.',
  RECOMMENDATION_CODE_REQUIRED: 'Recommendation code is required.',
  INVALID_MATCH_SCORE: `Match score must be between ${LUMEN_POLICY.MIN_MATCH_SCORE} and ${LUMEN_POLICY.MAX_MATCH_SCORE}.`,
  ASSESSMENT_REQUIRED: 'Match assessment is required.',
  EXPIRES_AT_REQUIRED: 'Recommendation expiration timestamp is required.',
  RECOMMENDATION_NOT_FOUND: 'Lumen recommendation not found.',
  RECOMMENDATION_NOT_PENDING: 'Only pending Lumen recommendations can be acted upon.',
  RECOMMENDATION_EXPIRED: 'This Lumen recommendation has expired.',
  LUMEN_GLOBALLY_DISABLED: 'Lumen AI matchmaking is currently disabled.',
  LUMEN_USER_DISABLED: 'Lumen AI matchmaking is disabled for your account.',
  ACTIVITY_EVENT_TYPE_REQUIRED: 'Lumen activity event type is required.',
  INVALID_TIMEZONE: 'Invalid IANA timezone identifier.',
  INVALID_DATE: 'A valid Date instance is required.',
  INVALID_SCHEDULED_UTC_HOUR: `Scheduled UTC hour must be an integer between ${LUMEN_POLICY.UTC_HOUR_MIN} and ${LUMEN_POLICY.UTC_HOUR_MAX}.`,
  TOO_MANY_COMPATIBILITY_HIGHLIGHTS: `Compatibility highlights cannot exceed ${LUMEN_POLICY.MAX_HIGHLIGHTS} items.`,
  DUPLICATE_RECOMMENDATION: 'A Lumen recommendation already exists for this candidate.',
} as const;
