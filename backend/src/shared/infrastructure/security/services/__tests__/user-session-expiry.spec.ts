import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import { USER_REDIS_KEYS } from '../../../constants/user-redis.constant';
import { UserRedisSessionService } from '../user-redis-session.service';

const REDIS_TEST_URI = 'redis://127.0.0.1:6379/12';
const INITIAL_SESSION_TTL_SECONDS = 2;
const EXPIRED_SESSION_TTL_SECONDS = 1;
const EXTENDED_SESSION_TTL_SECONDS = 5;
const LONG_SESSION_TTL_SECONDS = 60;
const SESSION_TTL_SAFETY_MARGIN_MS = 250;
const SESSION_EXPIRY_POLL_INTERVAL_MS = 100;
const SESSION_EXPIRY_TIMEOUT_MS = 1000;
const SESSION_EXPIRY_TEST_TIMEOUT_MS = 12000;

describe('UserRedisSessionService session expiry', () => {
  let redis: Redis;
  let sessionService: UserRedisSessionService;
  let originalRedisUri: string | undefined;
  const userIds: string[] = [];

  beforeAll(async () => {
    originalRedisUri = process.env.REDIS_URI;
    process.env.REDIS_URI = REDIS_TEST_URI;

    redis = new Redis(REDIS_TEST_URI, {
      lazyConnect: true,
      retryStrategy: () => null,
    });
    await redis.connect();
    await redis.ping();
    sessionService = new UserRedisSessionService();
  });

  afterEach(async () => {
    for (const userId of userIds) {
      await sessionService.revokeAllSessions(userId);
    }
    userIds.length = 0;
  });

  afterAll(async () => {
    if (sessionService) {
      await sessionService.onModuleDestroy();
    }
    if (redis && redis.status === 'ready') {
      await redis.quit();
    } else if (redis) {
      redis.disconnect();
    }

    if (originalRedisUri === undefined) {
      delete process.env.REDIS_URI;
    } else {
      process.env.REDIS_URI = originalRedisUri;
    }
  });

  it('extends an existing owned session and allows it to expire at the renewed TTL', async () => {
    const userId = `expiry-test:${randomUUID()}`;
    userIds.push(userId);
    const sessionId = await sessionService.createSession(
      userId,
      'expiry-test-device',
      '127.0.0.1',
      INITIAL_SESSION_TTL_SECONDS,
    );
    const [createdSession] = await sessionService.getSessions(userId);

    await new Promise((resolve) => setTimeout(resolve, SESSION_TTL_SAFETY_MARGIN_MS));
    await expect(sessionService.renewSession(userId, sessionId, EXTENDED_SESSION_TTL_SECONDS)).resolves.toBe(true);

    const sessionKey = `${USER_REDIS_KEYS.SESSION_DATA_PREFIX}:${sessionId}`;
    const timeToLive = await redis.pttl(sessionKey);
    expect(timeToLive).toBeGreaterThan(EXTENDED_SESSION_TTL_SECONDS * 1000 - SESSION_TTL_SAFETY_MARGIN_MS);
    await expect(sessionService.getSessions(userId)).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ sessionId })]),
    );

    await new Promise((resolve) =>
      setTimeout(resolve, INITIAL_SESSION_TTL_SECONDS * 1000 + SESSION_TTL_SAFETY_MARGIN_MS),
    );
    await expect(sessionService.getSessions(userId)).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ sessionId })]),
    );
    const [renewedSession] = await sessionService.getSessions(userId);
    expect(new Date(renewedSession.lastActive).getTime()).toBeGreaterThan(
      new Date(createdSession.lastActive).getTime(),
    );

    const expiryDeadline =
      Date.now() + EXTENDED_SESSION_TTL_SECONDS * 1000 + SESSION_EXPIRY_TIMEOUT_MS;
    let activeSessions = await sessionService.getSessions(userId);
    while (activeSessions.length > 0 && Date.now() < expiryDeadline) {
      await new Promise((resolve) => setTimeout(resolve, SESSION_EXPIRY_POLL_INTERVAL_MS));
      activeSessions = await sessionService.getSessions(userId);
    }
    expect(activeSessions).toHaveLength(0);
    expect(await redis.exists(sessionKey)).toBe(0);
  }, SESSION_EXPIRY_TEST_TIMEOUT_MS);

  it('rejects expired sessions and removes their stale user-set membership', async () => {
    const userId = `expired-session-test:${randomUUID()}`;
    userIds.push(userId);
    const sessionId = await sessionService.createSession(
      userId,
      'expired-session-device',
      '127.0.0.1',
      EXPIRED_SESSION_TTL_SECONDS,
    );

    await new Promise((resolve) =>
      setTimeout(resolve, EXPIRED_SESSION_TTL_SECONDS * 1000 + SESSION_TTL_SAFETY_MARGIN_MS),
    );

    await expect(sessionService.validateSession(userId, sessionId)).resolves.toBe(false);
    await expect(sessionService.getSessions(userId)).resolves.toEqual([]);
  });

  it('never restores a session when renewal races with revocation', async () => {
    const userId = `revocation-test:${randomUUID()}`;
    userIds.push(userId);
    const sessionId = await sessionService.createSession(
      userId,
      'race-test-device',
      '127.0.0.1',
      LONG_SESSION_TTL_SECONDS,
    );
    const sessionKey = `${USER_REDIS_KEYS.SESSION_DATA_PREFIX}:${sessionId}`;

    await Promise.all([
      sessionService.renewSession(userId, sessionId, EXTENDED_SESSION_TTL_SECONDS),
      sessionService.revokeSession(userId, sessionId),
    ]);

    await expect(sessionService.renewSession(userId, sessionId, EXTENDED_SESSION_TTL_SECONDS)).resolves.toBe(false);
    await expect(sessionService.validateSession(userId, sessionId)).resolves.toBe(false);
    await expect(redis.exists(sessionKey)).resolves.toBe(0);
  });

  it('does not renew a session owned by another user', async () => {
    const ownerUserId = `owner-test:${randomUUID()}`;
    const otherUserId = `other-user-test:${randomUUID()}`;
    userIds.push(ownerUserId, otherUserId);
    const sessionId = await sessionService.createSession(
      ownerUserId,
      'ownership-test-device',
      '127.0.0.1',
      LONG_SESSION_TTL_SECONDS,
    );

    await expect(
      sessionService.renewSession(otherUserId, sessionId, EXTENDED_SESSION_TTL_SECONDS),
    ).resolves.toBe(false);
    await expect(sessionService.validateSession(ownerUserId, sessionId)).resolves.toBe(true);
  });
});
