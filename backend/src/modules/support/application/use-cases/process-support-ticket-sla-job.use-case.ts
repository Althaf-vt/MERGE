import { Inject, Injectable } from '@nestjs/common';
import {
  CHECK_SUPPORT_TICKET_SLA_USE_CASE,
  ICheckSupportTicketSlaUseCase,
} from '../interfaces/check-support-ticket-sla.use-case.interface';
import { IProcessSupportTicketSlaJobUseCase } from '../interfaces/process-support-ticket-sla-job.use-case.interface';
import {
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  IEnqueueSupportSupervisorAlertJob,
} from '../interfaces/support-job-queue.interface';

@Injectable()
export class ProcessSupportTicketSlaJobUseCase implements IProcessSupportTicketSlaJobUseCase {
  constructor(
    @Inject(CHECK_SUPPORT_TICKET_SLA_USE_CASE) private readonly _checkSla: ICheckSupportTicketSlaUseCase,
    @Inject(ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB) private readonly _alerts: IEnqueueSupportSupervisorAlertJob,
  ) {}

  public async execute(ticketId: string): Promise<void> {
    const result = await this._checkSla.execute(ticketId);
    if (result.firstResponseBreached || result.resolutionBreached) {
      await this._alerts.enqueueSupervisorAlert(result.ticketId);
    }
  }
}
