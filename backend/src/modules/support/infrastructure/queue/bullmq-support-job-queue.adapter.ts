import { Inject, Injectable } from '@nestjs/common';
import {
  IEnqueueSupportAttachmentScanJob,
  IEnqueueSupportRoutingPoolDrainJob,
  IEnqueueSupportSupervisorAlertJob,
  IEnqueueSupportTicketClassificationJob,
  IEnqueueSupportTicketSlaCheckJob,
} from '../../application/interfaces/support-job-queue.interface';
import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { SUPPORT_JOB_NAMES } from './constants/support-jobs.constant';
import { SupportJob } from './interfaces/support-job.types';
import { ISupportJobSubmitter, SUPPORT_JOB_SUBMITTER } from './interfaces/support-queue-bridge.interface';

@Injectable()
export class BullMqSupportJobQueueAdapter
  implements
    IEnqueueSupportTicketClassificationJob,
    IEnqueueSupportRoutingPoolDrainJob,
    IEnqueueSupportTicketSlaCheckJob,
    IEnqueueSupportSupervisorAlertJob,
    IEnqueueSupportAttachmentScanJob
{
  constructor(@Inject(SUPPORT_JOB_SUBMITTER) private readonly _submitter: ISupportJobSubmitter) {}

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

  public enqueueAttachmentScan(ticketId: string, messageId: string): Promise<void> {
    return this._enqueue(
      { name: SUPPORT_JOB_NAMES.SCAN_ATTACHMENT, payload: { ticketId, messageId } },
      `${ticketId}-${messageId}`,
    );
  }

  private async _enqueue(job: SupportJob, key: string): Promise<void> {
    await this._submitter.submitJob(job.name, job.payload, { jobId: `${job.name}-${encodeURIComponent(key)}` });
  }
}
