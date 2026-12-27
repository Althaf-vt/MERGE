import { validateRequiredProductionEnv } from '../env-startup-validator';
import { EnvSource } from '../interfaces/env-startup-validator.types';

describe('validateRequiredProductionEnv', () => {
  const validProductionEnv: EnvSource = {
    NODE_ENV: 'production',
    MONGO_URI: 'mongodb+srv://cluster.example.net/merge',
    REDIS_URL: 'redis://:secret@redis:6379',
    JWT_ACCESS_SECRET: 'access-secret-value',
    JWT_REFRESH_SECRET: 'refresh-secret-value',
    KYC_HASH_PEPPER: 'pepper-value',
    AWS_REGION: 'ap-south-1',
    AWS_S3_BUCKET_NAME: 'merge-prod-assets',
    QDRANT_URL: 'https://qdrant.example.net',
    FRONTEND_URL: 'https://app.merge.example',
  };

  it('skips validation when NODE_ENV is not production', () => {
    expect(() => validateRequiredProductionEnv({ NODE_ENV: 'development' })).not.toThrow();
    expect(() => validateRequiredProductionEnv({ NODE_ENV: 'test' })).not.toThrow();
    expect(() => validateRequiredProductionEnv({})).not.toThrow();
  });

  it('passes in production when all required variables are populated', () => {
    expect(() => validateRequiredProductionEnv(validProductionEnv)).not.toThrow();
  });

  it('accepts REDIS_HOST or REDIS_URI and APP_URL as valid alias fallbacks', () => {
    expect(() =>
      validateRequiredProductionEnv({
        ...validProductionEnv,
        REDIS_URL: undefined,
        FRONTEND_URL: undefined,
        REDIS_HOST: 'redis',
        APP_URL: 'https://app.merge.example',
      }),
    ).not.toThrow();
  });

  it('throws listing only missing key names without exposing secret values', () => {
    let caughtError: Error | undefined;
    try {
      validateRequiredProductionEnv({
        ...validProductionEnv,
        MONGO_URI: '   ',
        JWT_ACCESS_SECRET: undefined,
        REDIS_URL: undefined,
      });
    } catch (error: unknown) {
      caughtError = error as Error;
    }

    expect(caughtError).toBeDefined();
    expect(caughtError?.message).toContain('MONGO_URI');
    expect(caughtError?.message).toContain('JWT_ACCESS_SECRET');
    expect(caughtError?.message).toContain('REDIS_URI | REDIS_URL | REDIS_HOST');
    expect(caughtError?.message).not.toContain('refresh-secret-value');
    expect(caughtError?.message).not.toContain('pepper-value');
  });
});
