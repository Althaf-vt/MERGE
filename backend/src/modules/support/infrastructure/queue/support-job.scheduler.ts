import { Inject, Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { SUPPORT_JOB_NAMES, SUPPORT_RECOVERY_SCHEDULER_ID } from './constants/support-jobs.constant';
import { SUPPORT_QUEUE_MESSAGES } from './constants/support-queue-messages.constant';
import { ISupportJobSchedulerClient, SUPPORT_JOB_SCHEDULER_CLIENT } from './interfaces/support-queue-bridge.interface';

@Injectable()
export class SupportJobScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly _logger = new Logger(SupportJobScheduler.name);
  private _unsubscribeReady?: () => void;
  private readonly _restoreOnReady = (): void => {
    void this._registerRecovery().catch(() =>
      this._logger.error(SUPPORT_QUEUE_MESSAGES.RECOVERY_SCHEDULER_RESTORE_FAILED),
    );
  };

  constructor(@Inject(SUPPORT_JOB_SCHEDULER_CLIENT) private readonly _schedulerClient: ISupportJobSchedulerClient) {}

  public async onApplicationBootstrap(): Promise<void> {
    this._unsubscribeReady = await this._schedulerClient.subscribeToReady(this._restoreOnReady);
    await this._registerRecovery();
  }

  public onModuleDestroy(): void {
    this._unsubscribeReady?.();
    this._unsubscribeReady = undefined;
  }

  private async _registerRecovery(): Promise<void> {
    const settings = EnvConfig.supportQueue;
    await this._schedulerClient.upsertRecurringSchedule({
      schedulerId: SUPPORT_RECOVERY_SCHEDULER_ID,
      everyMs: settings.recoveryIntervalMs,
      jobName: SUPPORT_JOB_NAMES.RECOVER_WORK,
      jobOptions: settings.jobOptions,
    });
  }
}
