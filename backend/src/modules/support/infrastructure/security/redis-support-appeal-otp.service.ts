import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { ISupportAppealOtpStore } from '../../application/interfaces/support-appeal-otp-store.interface';

@Injectable()
export class RedisSupportAppealOtpService implements ISupportAppealOtpStore, OnModuleDestroy {
  private readonly _redis: Redis;
  private readonly _prefix = 'support:appeal-otp';

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri);
  }

  async onModuleDestroy(): Promise<void> {
    await this._redis.quit();
  }

  async store(email: string, otp: string, ttlSeconds: number): Promise<void> {
    this._assertValidOtpInput(email, otp, ttlSeconds);
    try {
      await this._redis.set(this._getKey(email), otp, 'EX', ttlSeconds);
    } catch (error: unknown) {
      throw this._toRedisException(error);
    }
  }

  async verify(email: string, otp: string): Promise<boolean> {
    if (!email.trim() || !otp.trim()) return false;
    try {
      return (await this._redis.get(this._getKey(email))) === otp;
    } catch (error: unknown) {
      throw this._toRedisException(error);
    }
  }

  async delete(email: string): Promise<void> {
    if (!email.trim()) return;
    try {
      await this._redis.del(this._getKey(email));
    } catch (error: unknown) {
      throw this._toRedisException(error);
    }
  }

  private _getKey(email: string): string {
    return `${this._prefix}:${email.trim().toLowerCase()}`;
  }

  private _assertValidOtpInput(email: string, otp: string, ttlSeconds: number): void {
    if (!email.trim() || !otp.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.APPEAL_OTP_INVALID);
    }
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.APPEAL_OTP_INVALID);
    }
  }

  private _toRedisException(error: unknown): DomainException {
    const { message } = normalizeError(error);
    return new DomainException(
      ErrorCode.SERVICE_UNAVAILABLE,
      `${SUPPORT_ERROR_MESSAGES.SUPPORT_REDIS_UNAVAILABLE} (${message})`,
    );
  }
}
