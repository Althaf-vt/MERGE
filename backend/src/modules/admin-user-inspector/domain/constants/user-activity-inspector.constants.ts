export const USER_ACTIVITY_PAGINATION_LIMITS = {
  MIN_PAGE: 1,
  MAX_PAGE: 20,
  MIN_LIMIT: 1,
  DEFAULT_LIMIT: 15,
  MAX_LIMIT: 50,
} as const;

export const USER_ACTIVITY_ERROR_MESSAGES = {
  USER_NOT_FOUND: 'User not found.',
} as const;
