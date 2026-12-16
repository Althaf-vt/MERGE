export const LOGIN_ATTEMPTS_REDIS_KEYS = {
  ATTEMPTS_PREFIX: 'auth:login:attempts',
  LOCK_PREFIX: 'auth:login:lock',
} as const;
