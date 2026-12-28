export const BIOMETRIC_SERVICE_DEFAULTS = {
  DEFAULT_ML_SERVICE_URL: 'http://biometric-worker:8000/extract-embedding',
  DEFAULT_ML_SERVICE_BASE_URL: 'http://biometric-worker:8000',
  DEFAULT_TIMEOUT_MS: 60000,
  WORKER_SECRET_HEADER: 'X-Worker-Secret',
} as const;
