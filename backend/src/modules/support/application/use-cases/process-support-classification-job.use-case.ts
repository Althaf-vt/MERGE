import { Inject, Injectable } from '@nestjs/common';
import {
  CLASSIFY_SUPPORT_TICKET_USE_CASE,
  IClassifySupportTicketUseCase,
} from '../interfaces/classify-support-ticket.use-case.interface';
import { IProcessSupportClassificationJobUseCase } from '../interfaces/process-support-classification-job.use-case.interface';
import {
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  IEnqueueSupportRoutingPoolDrainJob,
  IEnqueueSupportSupervisorAlertJob,
} from '../interfaces/support-job-queue.interface';

@Injectable()
export class ProcessSupportClassificationJobUseCase implements IProcessSupportClassificationJobUseCase {
  constructor(
    @Inject(CLASSIFY_SUPPORT_TICKET_USE_CASE) private readonly _classify: IClassifySupportTicketUseCase,
    @Inject(ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB) private readonly _alerts: IEnqueueSupportSupervisorAlertJob,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB) private readonly _drain: IEnqueueSupportRoutingPoolDrainJob,
  ) {}

  public async execute(ticketId: string): Promise<void> {
    const result = await this._classify.execute(ticketId);
    if (result.requiresSupervisorAlert) await this._alerts.enqueueSupervisorAlert(result.ticketId);
    if (result.roundRobinPool) await this._drain.enqueuePoolDrain(result.roundRobinPool);
  }
}
