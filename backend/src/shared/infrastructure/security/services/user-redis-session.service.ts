import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import Redis from 'ioredis';
import { IUserSessionService, UserSessionData } from '../../../domain/interfaces/user-session.interface';
import { EnvConfig } from '../../config/env.config';
import { USER_REDIS_KEYS, USER_REDIS_SCRIPTS } from '../../constants/user-redis.constant';

@Injectable()
export class UserRedisSessionService implements IUserSessionService, OnModuleDestroy {
  private readonly _redis: Redis;

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri);
  }

  private _getUserSetKey(userId: string): string {
    return `${USER_REDIS_KEYS.SESSION_SET_PREFIX}:${userId}`;
  }

  private _getSessionKey(sessionId: string): string {
    return `${USER_REDIS_KEYS.SESSION_DATA_PREFIX}:${sessionId}`;
  }

  async onModuleDestroy(): Promise<void> {
    await this._redis.quit();
  }

  async createSession(userId: string, deviceInfo: string, ipAddress: string, ttlSeconds: number): Promise<string> {
    const sessionId = randomUUID();
    const sessionData: UserSessionData = {
      sessionId,
      userId,
      deviceInfo,
      ipAddress,
      lastActive: new Date(),
      createdAt: new Date(),
    };

    const pipeline = this._redis.pipeline();
    pipeline.sadd(this._getUserSetKey(userId), sessionId);
    pipeline.set(this._getSessionKey(sessionId), JSON.stringify(sessionData), 'EX', ttlSeconds);
    await pipeline.exec();

    return sessionId;
  }

  async renewSession(userId: string, sessionId: string, ttlSeconds: number): Promise<boolean> {
    const result: unknown = await this._redis.eval(
      USER_REDIS_SCRIPTS.RENEW_SESSION,
      2,
      this._getUserSetKey(userId),
      this._getSessionKey(sessionId),
      sessionId,
      new Date().toISOString(),
      String(ttlSeconds),
    );

    return result === 1;
  }

  async getSessions(userId: string): Promise<UserSessionData[]> {
    const sessionIds = await this._redis.smembers(this._getUserSetKey(userId));
    if (!sessionIds.length) return [];

    const sessionKeys = sessionIds.map((id) => this._getSessionKey(id));
    const rawSessions = await this._redis.mget(sessionKeys);

    const activeSessions: UserSessionData[] = [];
    const expiredSessionIds: string[] = [];

    rawSessions.forEach((raw, index) => {
      if (!raw) {
        expiredSessionIds.push(sessionIds[index]);
        return;
      }

      try {
        activeSessions.push(JSON.parse(raw) as UserSessionData);
      } catch {
        expiredSessionIds.push(sessionIds[index]);
      }
    });

    // Cleanup expired session from the user's set
    if (expiredSessionIds.length > 0) {
      await this._redis.srem(this._getUserSetKey(userId), ...expiredSessionIds);
    }

    // sort by most recently created
    return activeSessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async validateSession(userId: string, sessionId: string): Promise<boolean> {
    const result: unknown = await this._redis.eval(
      USER_REDIS_SCRIPTS.VALIDATE_SESSION,
      2,
      this._getUserSetKey(userId),
      this._getSessionKey(sessionId),
      sessionId,
    );

    return result === 1;
  }

  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const pipeline = this._redis.pipeline();
    pipeline.srem(this._getUserSetKey(userId), sessionId);
    pipeline.del(this._getSessionKey(sessionId));
    await pipeline.exec();
  }

  async revokeAllOtherSessions(userId: string, currentSessionId: string): Promise<void> {
    const sessionIds = await this._redis.smembers(this._getUserSetKey(userId));
    const sessionToRemove = sessionIds.filter((id) => id !== currentSessionId);

    if (sessionToRemove.length > 0) {
      const keysToRemove = sessionToRemove.map((id) => this._getSessionKey(id));
      const pipeline = this._redis.pipeline();
      pipeline.srem(this._getUserSetKey(userId), ...sessionToRemove);
      pipeline.del(...keysToRemove);
      await pipeline.exec();
    }
  }

  async revokeAllSessions(userId: string): Promise<void> {
    const sessionIds = await this._redis.smembers(this._getUserSetKey(userId));
    if (sessionIds.length > 0) {
      const keysToRemove = sessionIds.map((id) => this._getSessionKey(id));
      const pipeline = this._redis.pipeline();
      pipeline.del(this._getUserSetKey(userId));
      pipeline.del(...keysToRemove);
      await pipeline.exec();
    }
  }
}
