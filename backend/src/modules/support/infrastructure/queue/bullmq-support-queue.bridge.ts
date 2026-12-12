import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { SUPPORT_QUEUE_NAME } from './constants/support-jobs.constant';
import { SupportJob } from './interfaces/support-job.types';
import {
  ISupportJobSchedulerClient,
  ISupportJobSubmitter,
  SupportJobSubmissionOptions,
  SupportRecurringJobSchedule,
} from './interfaces/support-queue-bridge.interface';

@Injectable()
export class BullMqSupportQueueBridge implements ISupportJobSubmitter, ISupportJobSchedulerClient {
  constructor(
    @InjectQueue(SUPPORT_QUEUE_NAME)
    private readonly _queue: Queue<SupportJob['payload'] | Record<string, never>, void>,
  ) {}

  public async submitJob(
    name: SupportJob['name'],
    payload: SupportJob['payload'],
    options: SupportJobSubmissionOptions,
  ): Promise<void> {
    await this._queue.add(name, payload, { jobId: options.jobId });
  }

  public async upsertRecurringSchedule(schedule: SupportRecurringJobSchedule): Promise<void> {
    await this._queue.upsertJobScheduler(
      schedule.schedulerId,
      { every: schedule.everyMs },
      { name: schedule.jobName, data: {}, opts: schedule.jobOptions },
    );
  }

  public async subscribeToReady(listener: () => void): Promise<() => void> {
    const client = await this._queue.getBackend().client;
    client.on('ready', listener);
    return () => {
      client.off('ready', listener);
    };
  }
}
