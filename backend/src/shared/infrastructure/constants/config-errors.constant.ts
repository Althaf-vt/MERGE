export const CONFIG_ERROR_MESSAGES = {
  JWT_ACCESS_SECRET_REQUIRED: 'JWT_ACCESS_SECRET must be defined in environment configuration.',
  JWT_SECRETS_REQUIRED: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be defined in environment configuration.',
  PRODUCTION_ENV_MISSING_PREFIX: 'Missing required production environment variables: ',
} as const;

export const ENV_STARTUP_KEYS = {
  NODE_ENV: 'NODE_ENV',
  PRODUCTION_ENV_NAME: 'production',
} as const;

export const REQUIRED_PRODUCTION_ENV_GROUPS = [
  { label: 'MONGO_URI', keys: ['MONGO_URI'] },
  { label: 'REDIS_URI | REDIS_URL | REDIS_HOST', keys: ['REDIS_URI', 'REDIS_URL', 'REDIS_HOST'] },
  { label: 'JWT_ACCESS_SECRET', keys: ['JWT_ACCESS_SECRET'] },
  { label: 'JWT_REFRESH_SECRET', keys: ['JWT_REFRESH_SECRET'] },
  { label: 'KYC_HASH_PEPPER', keys: ['KYC_HASH_PEPPER'] },
  { label: 'AWS_REGION', keys: ['AWS_REGION'] },
  { label: 'AWS_S3_BUCKET_NAME', keys: ['AWS_S3_BUCKET_NAME'] },
  { label: 'QDRANT_URL', keys: ['QDRANT_URL'] },
  { label: 'FRONTEND_URL | APP_URL', keys: ['FRONTEND_URL', 'APP_URL'] },
] as const;
