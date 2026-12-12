import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  IEnqueueSupportRoutingPoolDrainJob,
  IEnqueueSupportSupervisorAlertJob,
  IEnqueueSupportTicketClassificationJob,
  IEnqueueSupportTicketSlaCheckJob,
} from '../../application/interfaces/support-job-queue.interface';
import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { SUPPORT_JOB_NAMES, SUPPORT_QUEUE_NAME } from './constants/support-jobs.constant';
import { SupportJob } from './interfaces/support-job.types';

@Injectable()
export class BullMqSupportJobQueueAdapter
  implements
    IEnqueueSupportTicketClassificationJob,
    IEnqueueSupportRoutingPoolDrainJob,
    IEnqueueSupportTicketSlaCheckJob,
    IEnqueueSupportSupervisorAlertJob
{
  constructor(@InjectQueue(SUPPORT_QUEUE_NAME) private readonly _queue: Queue<SupportJob['payload'], void>) {}

  public enqueueClassification(ticketId: string): Promise<void> {
    return this._enqueue({ name: SUPPORT_JOB_NAMES.CLASSIFY_TICKET, payload: { ticketId } }, ticketId);
  }

  public enqueuePoolDrain(poolKey: SupportRoutingPoolKey): Promise<void> {
    return this._enqueue({ name: SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL, payload: { poolKey } }, poolKey);
  }

  public enqueueSlaCheck(ticketId: string): Promise<void> {
    return this._enqueue({ name: SUPPORT_JOB_NAMES.CHECK_TICKET_SLA, payload: { ticketId } }, ticketId);
  }

  public enqueueSupervisorAlert(ticketId: string): Promise<void> {
    return this._enqueue({ name: SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS, payload: { ticketId } }, ticketId);
  }

  private async _enqueue(job: SupportJob, key: string): Promise<void> {
    await this._queue.add(job.name, job.payload, { jobId: `${job.name}-${encodeURIComponent(key)}` });
  }
}
