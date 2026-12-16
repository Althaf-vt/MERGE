import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ISystemSettingsCacheService } from '../../application/interfaces/system-settings-cache.interface';
import { SYSTEM_SETTINGS_DEFAULT_REVISION } from '../../domain/constants/system-settings.constants';
import { SystemSettingsSnapshot } from '../../domain/interfaces/system-settings.types';
import { SystemSettingsVersionVO } from '../../domain/value-objects/system-settings-version.vo';
import { SYSTEM_SETTINGS_CACHE_CONFIG } from '../constants/system-settings-redis.constant';

@Injectable()
export class SystemSettingsCacheService implements ISystemSettingsCacheService, OnModuleDestroy {
  private readonly _logger = new Logger(SystemSettingsCacheService.name);
  private readonly _redis: Redis;
  private _memorySnapshot: SystemSettingsSnapshot | null = null;
  private _memoryExpiresAt = 0;

  constructor() {
    this._redis = new Redis(EnvConfig.redis.uri);
  }

  async onModuleDestroy(): Promise<void> {
    await this._redis.quit();
  }

  async getSnapshot(): Promise<SystemSettingsSnapshot | null> {
    if (this._memorySnapshot && Date.now() < this._memoryExpiresAt) {
      return this._memorySnapshot;
    }

    try {
      const raw = await this._redis.get(SYSTEM_SETTINGS_CACHE_CONFIG.REDIS_SNAPSHOT_KEY);
      if (!raw) {
        return null;
      }

      const parsed = this._deserializeSnapshot(raw);
      if (!parsed) {
        await this._redis.del(SYSTEM_SETTINGS_CACHE_CONFIG.REDIS_SNAPSHOT_KEY);
        return null;
      }

      this._setMemoryCache(parsed);
      return parsed;
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Failed to read settings cache from Redis: ${message}`);
      return null;
    }
  }

  async setSnapshot(snapshot: SystemSettingsSnapshot): Promise<void> {
    this._setMemoryCache(snapshot);

    try {
      await this._redis.set(
        SYSTEM_SETTINGS_CACHE_CONFIG.REDIS_SNAPSHOT_KEY,
        JSON.stringify(snapshot),
        'EX',
        SYSTEM_SETTINGS_CACHE_CONFIG.REDIS_TTL_SECONDS,
      );
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Failed to write settings snapshot to Redis: ${message}`);
    }
  }

  async invalidate(): Promise<void> {
    this._memorySnapshot = null;
    this._memoryExpiresAt = 0;

    try {
      await this._redis.del(SYSTEM_SETTINGS_CACHE_CONFIG.REDIS_SNAPSHOT_KEY);
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Failed to invalidate settings snapshot in Redis: ${message}`);
    }
  }

  private _setMemoryCache(snapshot: SystemSettingsSnapshot): void {
    this._memorySnapshot = snapshot;
    this._memoryExpiresAt = Date.now() + SYSTEM_SETTINGS_CACHE_CONFIG.LOCAL_MEMORY_TTL_MS;
  }

  private _deserializeSnapshot(raw: string): SystemSettingsSnapshot | null {
    try {
      const parsed = JSON.parse(raw) as SystemSettingsSnapshot;
      if (
        !parsed ||
        typeof parsed.revision !== 'number' ||
        !Number.isSafeInteger(parsed.revision) ||
        parsed.revision < SYSTEM_SETTINGS_DEFAULT_REVISION ||
        typeof parsed.version !== 'string' ||
        !parsed.general ||
        !Array.isArray(parsed.notifications?.templates)
      ) {
        return null;
      }

      SystemSettingsVersionVO.fromString(parsed.version);

      return {
        ...parsed,
        createdAt: parsed.createdAt ? new Date(parsed.createdAt) : undefined,
        updatedAt: parsed.updatedAt ? new Date(parsed.updatedAt) : undefined,
      };
    } catch {
      return null;
    }
  }
}
