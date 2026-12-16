export const DISCOVERY_ERROR_MESSAGES = {
  USER_ID_REQUIRED: 'User ID is required.',
  TARGET_USER_REQUIRED: 'Target user ID is required.',
  CANNOT_PASS_SELF: 'Cannot pass on yourself.',
  CANNOT_VIEW_SELF_PROFILE: 'Cannot view your own profile in discovery.',
  CANDIDATE_PROFILE_UNAVAILABLE: 'Candidate profile is unavailable or no longer accessible.',
  VIEWER_PROFILE_INELIGIBLE: 'Your profile must be active, visible, and eligible to browse discovery.',
  INVALID_PERSONALITY_VECTOR: 'Personality vector missing or invalid. Please complete the Casting Director interview.',
  USER_SEARCH_CONTEXT_NOT_FOUND: 'User search context could not be resolved.',
  ADVANCED_FILTERS_SUBSCRIPTION_REQUIRED:
    'An active MERGE Premium subscription with advanced discovery filters is required.',
  INVALID_AGE_RANGE: 'Minimum age cannot exceed maximum age.',
  INVALID_HEIGHT_RANGE: 'Minimum height cannot exceed maximum height.',
} as const;
