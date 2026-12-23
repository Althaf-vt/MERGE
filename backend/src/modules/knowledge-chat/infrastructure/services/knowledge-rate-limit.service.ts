import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  IKnowledgeRateLimitPort,
  KnowledgeQuotaScope,
} from '../../application/interfaces/knowledge-rate-limit.interface';
import {
  KNOWLEDGE_QUEUE_ERRORS,
  KNOWLEDGE_RATE_LIMIT_CONSTANTS,
} from '../constants/knowledge-ingestion-queue.constant';

@Injectable()
export class KnowledgeRateLimitService implements IKnowledgeRateLimitPort, OnModuleDestroy {
  private readonly _logger = new Logger(KnowledgeRateLimitService.name);
  private readonly _redis: Redis;

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri, {
      lazyConnect: true,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
    this._redis.on('error', (error: Error) => {
      this._logger.warn(`Knowledge rate-limit Redis error: ${error.message}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    if (this._redis.status !== 'end') {
      await this._redis.quit().catch(() => undefined);
    }
  }

  async acquireSessionSlot(principalKey: string, maxConcurrent: number): Promise<() => Promise<void>> {
    const slotKey = `${KNOWLEDGE_RATE_LIMIT_CONSTANTS.KEY_PREFIX}:${KNOWLEDGE_RATE_LIMIT_CONSTANTS.INFLIGHT_KEY_SEGMENT}:${principalKey}`;
    try {
      const current = await this._redis.incr(slotKey);
      if (current === 1) {
        await this._redis.expire(slotKey, KNOWLEDGE_RATE_LIMIT_CONSTANTS.CONCURRENCY_TTL_SECONDS);
      }
      if (current > maxConcurrent) {
        await this._redis.decr(slotKey);
        throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, KNOWLEDGE_QUEUE_ERRORS.CONCURRENCY_LIMIT_EXCEEDED);
      }
    } catch (error: unknown) {
      if (error instanceof DomainException) throw error;
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_QUEUE_ERRORS.RATE_LIMITER_UNAVAILABLE);
    }

    return async (): Promise<void> => {
      await this._redis.decr(slotKey).catch(() => undefined);
    };
  }

  async reserveProviderQuota(scope: KnowledgeQuotaScope, rpm: number, rpd: number): Promise<void> {
    const minuteKey = `${KNOWLEDGE_RATE_LIMIT_CONSTANTS.KEY_PREFIX}:${scope}:${KNOWLEDGE_RATE_LIMIT_CONSTANTS.QUOTA_MINUTE_SEGMENT}`;
    const dayKey = `${KNOWLEDGE_RATE_LIMIT_CONSTANTS.KEY_PREFIX}:${scope}:${KNOWLEDGE_RATE_LIMIT_CONSTANTS.QUOTA_DAY_SEGMENT}`;

    try {
      const minuteCount = await this._redis.incr(minuteKey);
      if (minuteCount === 1) {
        await this._redis.expire(minuteKey, KNOWLEDGE_RATE_LIMIT_CONSTANTS.MINUTE_TTL_SECONDS);
      }
      if (minuteCount > rpm) {
        throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, KNOWLEDGE_QUEUE_ERRORS.PROVIDER_QUOTA_EXCEEDED);
      }

      const dayCount = await this._redis.incr(dayKey);
      if (dayCount === 1) {
        await this._redis.expire(dayKey, KNOWLEDGE_RATE_LIMIT_CONSTANTS.DAY_TTL_SECONDS);
      }
      if (dayCount > rpd) {
        throw new DomainException(ErrorCode.RATE_LIMIT_EXCEEDED, KNOWLEDGE_QUEUE_ERRORS.PROVIDER_QUOTA_EXCEEDED);
      }
    } catch (error: unknown) {
      if (error instanceof DomainException) throw error;
      throw new DomainException(ErrorCode.SERVICE_UNAVAILABLE, KNOWLEDGE_QUEUE_ERRORS.RATE_LIMITER_UNAVAILABLE);
    }
  }
}
