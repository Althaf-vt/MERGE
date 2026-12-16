import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import { EnvConfig } from '../../../../../shared/infrastructure/config/env.config';
import { USER_POLICY } from '../../../domain/constants/user.constants';
import { RedisLoginAttemptsService } from '../redis-login-attempts.service';

const MAX_FAILED_ATTEMPTS = 3;
const LOCK_DURATION_SECONDS = 2;
const LONG_LOCK_DURATION_SECONDS = 30;
const EXPIRY_POLL_INTERVAL_MS = 100;
const EXPIRY_TIMEOUT_BUFFER_MS = 1_000;

describe('RedisLoginAttemptsService', () => {
  let redis: Redis;
  let service: RedisLoginAttemptsService;
  const trackedEmails: string[] = [];

  beforeAll(async () => {
    redis = new Redis(EnvConfig.redis.uri, { lazyConnect: true, retryStrategy: () => null });
    await redis.connect();
    await redis.ping();
    service = new RedisLoginAttemptsService(redis);
  });

  afterEach(async () => {
    for (const email of trackedEmails) {
      await service.clearAttempts(email);
    }
    trackedEmails.length = 0;
  });

  afterAll(async () => {
    if (redis && redis.status === 'ready') {
      await redis.quit();
    } else if (redis) {
      redis.disconnect();
    }
  });

  it('tracks failures atomically across concurrent requests, locks at threshold, and expires after TTL', async () => {
    const email = `lockout-${randomUUID()}@example.com`;
    trackedEmails.push(email);

    const results = await Promise.all([
      service.recordFailure(email.toUpperCase(), MAX_FAILED_ATTEMPTS, LOCK_DURATION_SECONDS),
      service.recordFailure(`  ${email}  `, MAX_FAILED_ATTEMPTS, LOCK_DURATION_SECONDS),
      service.recordFailure(email, MAX_FAILED_ATTEMPTS, LOCK_DURATION_SECONDS),
    ]);

    const lockedResults = results.filter((result) => result.isLocked);
    expect(lockedResults).toHaveLength(1);
    expect(lockedResults[0].attempts).toBe(MAX_FAILED_ATTEMPTS);
    expect(await service.getLockRemainingSeconds(email)).toBeGreaterThan(0);

    const expiryDeadline =
      Date.now() + LOCK_DURATION_SECONDS * USER_POLICY.MILLISECONDS_PER_SECOND + EXPIRY_TIMEOUT_BUFFER_MS;
    let remainingSeconds = await service.getLockRemainingSeconds(email);
    while (remainingSeconds > 0 && Date.now() < expiryDeadline) {
      await new Promise((resolve) => setTimeout(resolve, EXPIRY_POLL_INTERVAL_MS));
      remainingSeconds = await service.getLockRemainingSeconds(email);
    }
    expect(remainingSeconds).toBe(0);
  });

  it('clears failed attempts on successful login across equivalent email spellings', async () => {
    const email = `reset-${randomUUID()}@example.com`;
    trackedEmails.push(email);

    await service.recordFailure(`  ${email.toUpperCase()} `, MAX_FAILED_ATTEMPTS, LONG_LOCK_DURATION_SECONDS);
    await service.recordFailure(email, MAX_FAILED_ATTEMPTS, LONG_LOCK_DURATION_SECONDS);
    await service.clearAttempts(` ${email.toUpperCase()}`);

    const afterReset = await service.recordFailure(email, MAX_FAILED_ATTEMPTS, LONG_LOCK_DURATION_SECONDS);
    expect(afterReset).toEqual({ attempts: 1, isLocked: false, remainingLockSeconds: 0 });
  });
});
