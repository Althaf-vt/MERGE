import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { Queue, RedisClient } from 'bullmq';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  SUPPORT_JOB_NAMES,
  SUPPORT_QUEUE_NAME,
  SUPPORT_RECOVERY_SCHEDULER_ID,
} from './constants/support-jobs.constant';
import { SUPPORT_QUEUE_MESSAGES } from './constants/support-queue-messages.constant';

@Injectable()
export class SupportJobScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly _logger = new Logger(SupportJobScheduler.name);
  private _client?: RedisClient;
  private readonly _restoreOnReady = (): void => {
    void this._registerRecovery().catch(() =>
      this._logger.error(SUPPORT_QUEUE_MESSAGES.RECOVERY_SCHEDULER_RESTORE_FAILED),
    );
  };

  constructor(@InjectQueue(SUPPORT_QUEUE_NAME) private readonly _queue: Queue<Record<string, never>, void>) {}

  public async onApplicationBootstrap(): Promise<void> {
    this._client = await this._queue.getBackend().client;
    this._client.on('ready', this._restoreOnReady);
    await this._registerRecovery();
  }

  public onModuleDestroy(): void {
    this._client?.off('ready', this._restoreOnReady);
  }

  private async _registerRecovery(): Promise<void> {
    const settings = EnvConfig.supportQueue;
    await this._queue.upsertJobScheduler(
      SUPPORT_RECOVERY_SCHEDULER_ID,
      { every: settings.recoveryIntervalMs },
      { name: SUPPORT_JOB_NAMES.RECOVER_WORK, data: {}, opts: settings.jobOptions },
    );
  }
}
