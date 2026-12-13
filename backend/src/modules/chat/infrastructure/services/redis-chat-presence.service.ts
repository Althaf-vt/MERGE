import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { IChatPresenceService } from '../../application/interfaces/chat-presence.service.interface';
import { CHAT_REDIS_KEYS } from '../../domain/constants/chat.constants';

@Injectable()
export class RedisChatPresenceService implements IChatPresenceService, OnModuleDestroy {
  private readonly _redis: Redis;

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri);
  }

  async onModuleDestroy(): Promise<void> {
    await this._redis.quit();
  }

  private _getUserSocketsKey(userId: string): string {
    return `${CHAT_REDIS_KEYS.PRESENCE_SOCKETS_PREFIX}:${userId.trim()}`;
  }

  async registerSocket(userId: string, socketId: string): Promise<void> {
    const key = this._getUserSocketsKey(userId);
    const pipeline = this._redis.pipeline();
    pipeline.sadd(key, socketId);
    pipeline.expire(key, EnvConfig.chat.presenceTtlSeconds);
    await pipeline.exec();
  }

  async unregisterSocket(userId: string, socketId: string): Promise<void> {
    const key = this._getUserSocketsKey(userId);
    await this._redis.srem(key, socketId);
  }

  async refreshPresence(userId: string): Promise<void> {
    const key = this._getUserSocketsKey(userId);
    await this._redis.expire(key, EnvConfig.chat.presenceTtlSeconds);
  }

  async isUserOnline(userId: string): Promise<boolean> {
    const key = this._getUserSocketsKey(userId);
    const activeCount = await this._redis.scard(key);
    return activeCount > 0;
  }
}
