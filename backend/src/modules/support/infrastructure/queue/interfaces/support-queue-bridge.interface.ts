import { JobsOptions } from 'bullmq';
import { SupportJob } from './support-job.types';

export const SUPPORT_JOB_SUBMITTER = 'SUPPORT_JOB_SUBMITTER';
export const SUPPORT_JOB_SCHEDULER_CLIENT = 'SUPPORT_JOB_SCHEDULER_CLIENT';

export interface SupportJobSubmissionOptions {
  readonly jobId: string;
}

export interface SupportRecurringJobSchedule {
  readonly schedulerId: string;
  readonly everyMs: number;
  readonly jobName: SupportJob['name'];
  readonly jobOptions: JobsOptions;
}

export interface ISupportJobSubmitter {
  submitJob(
    name: SupportJob['name'],
    payload: SupportJob['payload'],
    options: SupportJobSubmissionOptions,
  ): Promise<void>;
}

export interface ISupportJobSchedulerClient {
  upsertRecurringSchedule(schedule: SupportRecurringJobSchedule): Promise<void>;
  subscribeToReady(listener: () => void): Promise<() => void>;
}
