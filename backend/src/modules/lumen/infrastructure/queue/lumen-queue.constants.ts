export const LUMEN_QUEUE_BRIDGE = 'LUMEN_QUEUE_BRIDGE';

export const LUMEN_QUEUE_CONFIG = {
  QUEUE_NAME: 'lumen-scheduler',
  PLANNER_SCHEDULER_ID: 'lumen-hourly-planner-cron',
  DISPATCHER_SCHEDULER_ID: 'lumen-hourly-dispatcher-cron',
  EXPIRY_SWEEP_SCHEDULER_ID: 'lumen-expiry-sweep-cron',
  PLANNER_JOB_NAME: 'lumen-hourly-planner',
  DISPATCHER_JOB_NAME: 'lumen-hourly-dispatcher',
  EXPIRY_SWEEP_JOB_NAME: 'lumen-expiry-sweep',
  GENERATE_RECOMMENDATION_JOB_NAME: 'generate-lumen-recommendation',
  HOURLY_CRON_PATTERN: '0 * * * *',
  WORKER_CONCURRENCY: 5,
  RATE_LIMIT_MAX_JOBS: 10,
  RATE_LIMIT_DURATION_MS: 1000,
  JOB_ATTEMPTS: 3,
  JOB_BACKOFF_DELAY_MS: 5000,
  BACKOFF_TYPE: 'exponential',
  REMOVE_ON_FAIL_COUNT: 100,
  GENERATE_JOB_ID_PREFIX: 'lumen-gen',
  DATE_SLICE_END_INDEX: 10,
} as const;
