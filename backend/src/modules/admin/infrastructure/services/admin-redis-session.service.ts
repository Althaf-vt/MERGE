import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import {
  AdminLiveRbacSnapshot,
  AdminSessionData,
  IAdminSessionService,
} from '../../domain/interfaces/admin-session.interface';
import Redis from 'ioredis';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { ADMIN_REDIS_KEYS } from '../constants/admin-redis.constant';

@Injectable()
export class AdminRedisSessionService implements IAdminSessionService {
  private readonly _redis: Redis;

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri);
  }

  private _getAdminSetKey(adminId: string): string {
    return `${ADMIN_REDIS_KEYS.SESSION_SET_PREFIX}:${adminId}`;
  }

  private _getSessionKey(sessionId: string): string {
    return `${ADMIN_REDIS_KEYS.SESSION_DATA_PREFIX}:${sessionId}`;
  }

  private _getRbacKey(adminId: string): string {
    return `${ADMIN_REDIS_KEYS.RBAC_PREFIX}:${adminId}`;
  }

  async createSession(
    adminId: string,
    deviceInfo: string,
    ipAddress: string,
    ttlSeconds: number,
  ): Promise<string> {
    const sessionId = uuidv4();
    const now = new Date();
    const sessionData: AdminSessionData = {
      sessionId,
      adminId,
      deviceInfo,
      ipAddress,
      lastActive: now,
      createdAt: now,
    };

    const pipeline = this._redis.pipeline();
    pipeline.sadd(this._getAdminSetKey(adminId), sessionId);
    pipeline.set(
      this._getSessionKey(sessionId),
      JSON.stringify(sessionData),
      'EX',
      ttlSeconds,
    );
    await pipeline.exec();

    return sessionId;
  }

  async getSessions(adminId: string): Promise<AdminSessionData[]> {
    const sessionIds = await this._redis.smembers(
      this._getAdminSetKey(adminId),
    );
    if (!sessionIds.length) {
      return [];
    }

    const sessionKeys = sessionIds.map((id) => this._getSessionKey(id));
    const rawSessions = await this._redis.mget(sessionKeys);

    const activeSessions: AdminSessionData[] = [];
    const expiredSessionIds: string[] = [];

    rawSessions.forEach((raw, index) => {
      if (!raw) {
        expiredSessionIds.push(sessionIds[index]);
        return;
      }

      try {
        activeSessions.push(JSON.parse(raw) as AdminSessionData);
      } catch {
        expiredSessionIds.push(sessionIds[index]);
      }
    });

    if (expiredSessionIds.length > 0) {
      await this._redis.srem(
        this._getAdminSetKey(adminId),
        ...expiredSessionIds,
      );
    }

    return activeSessions.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  async validateSession(adminId: string, sessionId: string): Promise<boolean> {
    const [isMember, sessionExists] = await Promise.all([
      this._redis.sismember(this._getAdminSetKey(adminId), sessionId),
      this._redis.exists(this._getSessionKey(sessionId)),
    ]);

    if (isMember === 1 && sessionExists === 1) {
      return true;
    }

    if (isMember === 1 && sessionExists === 0) {
      await this._redis.srem(this._getAdminSetKey(adminId), sessionId);
    }

    return false;
  }

  async refreshSession(
    adminId: string,
    sessionId: string,
    ttlSeconds: number,
  ): Promise<void> {
    const sessionKey = this._getSessionKey(sessionId);
    const raw = await this._redis.get(sessionKey);
    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as AdminSessionData;
      const updated: AdminSessionData = {
        ...parsed,
        lastActive: new Date(),
      };
      const pipeline = this._redis.pipeline();
      pipeline.sadd(this._getAdminSetKey(adminId), sessionId);
      pipeline.set(sessionKey, JSON.stringify(updated), 'EX', ttlSeconds);
      await pipeline.exec();
    } catch {
      await this._redis.expire(sessionKey, ttlSeconds);
    }
  }

  async revokeSession(adminId: string, sessionId: string): Promise<void> {
    const pipeline = this._redis.pipeline();
    pipeline.srem(this._getAdminSetKey(adminId), sessionId);
    pipeline.del(this._getSessionKey(sessionId));
    await pipeline.exec();
  }

  async revokeAllOtherSessions(
    adminId: string,
    currentSessionId: string,
  ): Promise<void> {
    const sessionIds = await this._redis.smembers(
      this._getAdminSetKey(adminId),
    );
    const sessionsToRemove = sessionIds.filter((id) => id !== currentSessionId);

    if (sessionsToRemove.length > 0) {
      const keysToRemove = sessionsToRemove.map((id) =>
        this._getSessionKey(id),
      );
      const pipeline = this._redis.pipeline();
      pipeline.srem(this._getAdminSetKey(adminId), ...sessionsToRemove);
      pipeline.del(...keysToRemove);
      await pipeline.exec();
    }
  }

  async revokeAllSessions(adminId: string): Promise<void> {
    const sessionIds = await this._redis.smembers(
      this._getAdminSetKey(adminId),
    );
    if (sessionIds.length > 0) {
      const keysToRemove = sessionIds.map((id) => this._getSessionKey(id));
      const pipeline = this._redis.pipeline();
      pipeline.del(this._getAdminSetKey(adminId));
      pipeline.del(...keysToRemove);
      await pipeline.exec();
    } else {
      await this._redis.del(this._getAdminSetKey(adminId));
    }
  }

  async getRbacSnapshot(
    adminId: string,
  ): Promise<AdminLiveRbacSnapshot | null> {
    const key = this._getRbacKey(adminId);
    const raw = await this._redis.get(key);
    if (!raw) {
      return null;
    }

    try {
      return JSON.parse(raw) as AdminLiveRbacSnapshot;
    } catch {
      await this._redis.del(key);
      return null;
    }
  }

  async setRbacSnapshot(
    adminId: string,
    snapshot: AdminLiveRbacSnapshot,
    ttlSeconds: number = ADMIN_POLICY.RBAC_CACHE_TTL_SECONDS,
  ): Promise<void> {
    await this._redis.set(
      this._getRbacKey(adminId),
      JSON.stringify(snapshot),
      'EX',
      ttlSeconds,
    );
  }

  async invalidateRbacSnapshot(adminId: string): Promise<void> {
    await this._redis.del(this._getRbacKey(adminId));
  }
}
