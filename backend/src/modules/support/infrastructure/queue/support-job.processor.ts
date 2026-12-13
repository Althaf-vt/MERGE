import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Job } from 'bullmq';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  DRAIN_SUPPORT_ROUTING_POOL_USE_CASE,
  IDrainSupportRoutingPoolUseCase,
} from '../../application/interfaces/drain-support-routing-pool.use-case.interface';
import {
  INotifySupportSupervisorsUseCase,
  NOTIFY_SUPPORT_SUPERVISORS_USE_CASE,
} from '../../application/interfaces/notify-support-supervisors.use-case.interface';
import {
  IProcessSupportClassificationJobUseCase,
  PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE,
} from '../../application/interfaces/process-support-classification-job.use-case.interface';
import {
  IProcessSupportTicketSlaJobUseCase,
  PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE,
} from '../../application/interfaces/process-support-ticket-sla-job.use-case.interface';
import {
  IRecoverSupportWorkUseCase,
  RECOVER_SUPPORT_WORK_USE_CASE,
} from '../../application/interfaces/recover-support-work.use-case.interface';
import {
  IScanSupportAttachmentUseCase,
  SCAN_SUPPORT_ATTACHMENT_USE_CASE,
} from '../../application/interfaces/scan-support-attachment.use-case.interface';
import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { SUPPORT_JOB_NAMES, SUPPORT_QUEUE_NAME } from './constants/support-jobs.constant';
import { SUPPORT_QUEUE_MESSAGES } from './constants/support-queue-messages.constant';
import { SupportJobDecoder } from './support-job.decoder';

@Processor(SUPPORT_QUEUE_NAME)
export class SupportJobProcessor extends WorkerHost implements OnApplicationBootstrap {
  private readonly _logger = new Logger(SupportJobProcessor.name);

  constructor(
    @Inject(PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE)
    private readonly _classification: IProcessSupportClassificationJobUseCase,
    @Inject(DRAIN_SUPPORT_ROUTING_POOL_USE_CASE) private readonly _drain: IDrainSupportRoutingPoolUseCase,
    @Inject(PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE) private readonly _sla: IProcessSupportTicketSlaJobUseCase,
    @Inject(NOTIFY_SUPPORT_SUPERVISORS_USE_CASE) private readonly _notify: INotifySupportSupervisorsUseCase,
    @Inject(RECOVER_SUPPORT_WORK_USE_CASE) private readonly _recovery: IRecoverSupportWorkUseCase,
    @Inject(SCAN_SUPPORT_ATTACHMENT_USE_CASE) private readonly _scanAttachment: IScanSupportAttachmentUseCase,
  ) {
    super();
  }

  onApplicationBootstrap(): void {
    this.worker.concurrency = EnvConfig.supportQueue.concurrency;
  }

  public async process(rawJob: Job<unknown>): Promise<void> {
    const job = SupportJobDecoder.decode(rawJob.name, rawJob.data);
    const settings = EnvConfig.supportQueue;
    switch (job.name) {
      case SUPPORT_JOB_NAMES.CLASSIFY_TICKET:
        return this._classification.execute(job.payload.ticketId);
      case SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL: {
        const result = await this._drain.execute(job.payload.poolKey, settings.drainLimit);
        const summary = SUPPORT_QUEUE_MESSAGES.ROUTING_DRAIN_SUMMARY(job.payload.poolKey, result);
        if (result.failedCount > 0) {
          this._logger.warn(summary);
        } else {
          this._logger.log(summary);
        }
        return;
      }
      case SUPPORT_JOB_NAMES.CHECK_TICKET_SLA:
        return this._sla.execute(job.payload.ticketId);
      case SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS:
        return this._notify.execute(job.payload.ticketId, {
          pendingPageSize: settings.alertPageSize,
          claimDurationMs: settings.alertClaimDurationMs,
        });
      case SUPPORT_JOB_NAMES.SCAN_ATTACHMENT: {
        await this._scanAttachment.execute({
          ticketId: job.payload.ticketId,
          messageId: job.payload.messageId,
        });
        return;
      }
      case SUPPORT_JOB_NAMES.RECOVER_WORK:
        return this._recovery.execute({
          pageSize: settings.recoveryPageSize,
          pageBudgetPerSource: settings.recoveryPagesPerSource,
          leaseDurationMs: settings.recoveryLeaseDurationMs,
          lifecycleLimitPerTransition: settings.lifecycleLimit,
          poolKeys: Object.values(SupportRoutingPoolKey),
        });
    }
  }

  @OnWorkerEvent('failed')
  public onFailed(job?: Job<unknown>): void {
    if (job) this._logger.warn(SUPPORT_QUEUE_MESSAGES.JOB_FAILED(job.name));
  }
}
