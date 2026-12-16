export const SYSTEM_SETTINGS_CACHE_CONFIG = {
  REDIS_SNAPSHOT_KEY: 'system:settings:snapshot:v3',
  REDIS_TTL_SECONDS: 300,
  LOCAL_MEMORY_TTL_MS: 20_000,
} as const;
