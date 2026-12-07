import { Injectable } from '@nestjs/common';
import {
  AdminLiveRbacSnapshot,
  IAdminSessionService,
} from '../../domain/interfaces/admin-session.interface';
import Redis from 'ioredis';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';

@Injectable()
export class AdminRedisSessionService implements IAdminSessionService {
  private readonly _redis: Redis;
  private readonly _prefix = 'admin:session';
  private readonly _rbacPrefix = 'admin:rbac';

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri);
  }

  private _getKey(adminId: string): string {
    return `${this._prefix}:${adminId}`;
  }

  private _getRbacKey(adminId: string): string {
    return `${this._rbacPrefix}:${adminId}`;
  }

  async createSession(adminId: string, ttlSeconds: number): Promise<void> {
    // Set an 'ACTIVE' flag for the duration of the refresh token lifecycle
    await this._redis.set(this._getKey(adminId), 'ACTIVE', 'EX', ttlSeconds);
  }

  async hasValidSession(adminId: string): Promise<boolean> {
    const status = await this._redis.get(this._getKey(adminId));
    return status === 'ACTIVE';
  }

  async deleteSession(adminId: string): Promise<void> {
    await this._redis.del(this._getKey(adminId));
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
