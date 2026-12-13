import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ChatRateLimitResult, IChatRateLimiter } from '../../application/interfaces/chat-rate-limiter.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_REDIS_KEYS } from '../../domain/constants/chat.constants';

@Injectable()
export class RedisChatRateLimiterService implements IChatRateLimiter, OnModuleDestroy {
  private readonly _redis: Redis;

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri);
  }

  async onModuleDestroy(): Promise<void> {
    await this._redis.quit();
  }

  async consume(
    scope: string,
    identifier: string,
    maxRequests: number,
    windowSeconds: number,
  ): Promise<ChatRateLimitResult> {
    if (
      !scope.trim() ||
      !identifier.trim() ||
      !Number.isSafeInteger(maxRequests) ||
      maxRequests <= 0 ||
      !Number.isSafeInteger(windowSeconds) ||
      windowSeconds <= 0
    ) {
      throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, CHAT_ERROR_MESSAGES.RATE_LIMIT_EXCEEDED);
    }

    const key = `${CHAT_REDIS_KEYS.RATE_LIMIT_PREFIX}:${scope.trim()}:${identifier.trim()}`;
    try {
      const count = await this._redis.incr(key);
      if (count === 1) {
        await this._redis.expire(key, windowSeconds);
      }

      const ttl = await this._redis.ttl(key);
      const allowed = count <= maxRequests;
      return {
        allowed,
        remaining: Math.max(0, maxRequests - count),
        retryAfterSeconds: allowed ? 0 : Math.max(0, ttl),
      };
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      throw new DomainException(
        ErrorCode.SERVICE_UNAVAILABLE,
        `${CHAT_ERROR_MESSAGES.CHAT_REDIS_UNAVAILABLE} (${message})`,
      );
    }
  }
}
