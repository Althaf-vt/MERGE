import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { LOGIN_ATTEMPTS_REDIS_KEYS, LOGIN_ATTEMPTS_REDIS_SCRIPTS } from '../constants/redis-keys.constant';
import { ILoginAttemptsService, LoginAttemptFailureResult } from '../../domain/interfaces/login-attempts.interface';
import { REDIS_CLIENT } from './redis-handoff.service';

@Injectable()
export class RedisLoginAttemptsService implements ILoginAttemptsService {
  constructor(@Inject(REDIS_CLIENT) private readonly _redis: Redis) {}

  private _normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private _getAttemptsKey(email: string): string {
    return `${LOGIN_ATTEMPTS_REDIS_KEYS.ATTEMPTS_PREFIX}:${this._normalizeEmail(email)}`;
  }

  private _getLockKey(email: string): string {
    return `${LOGIN_ATTEMPTS_REDIS_KEYS.LOCK_PREFIX}:${this._normalizeEmail(email)}`;
  }

  async getLockRemainingSeconds(email: string): Promise<number> {
    const ttl = await this._redis.ttl(this._getLockKey(email));
    return ttl > 0 ? ttl : 0;
  }

  async recordFailure(
    email: string,
    maxFailedAttempts: number,
    lockoutDurationSeconds: number,
  ): Promise<LoginAttemptFailureResult> {
    if (maxFailedAttempts <= 0 || lockoutDurationSeconds <= 0) {
      return { attempts: 0, isLocked: false, remainingLockSeconds: 0 };
    }

    const result = (await this._redis.eval(
      LOGIN_ATTEMPTS_REDIS_SCRIPTS.RECORD_FAILURE,
      2,
      this._getAttemptsKey(email),
      this._getLockKey(email),
      String(maxFailedAttempts),
      String(lockoutDurationSeconds),
    )) as [number, number, number];

    return {
      attempts: Number(result[0]),
      isLocked: Number(result[1]) === 1,
      remainingLockSeconds: Number(result[2]),
    };
  }

  async clearAttempts(email: string): Promise<void> {
    await this._redis.del(this._getAttemptsKey(email), this._getLockKey(email));
  }
}
