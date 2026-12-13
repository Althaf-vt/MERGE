import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportSupervisorRecipientFacade,
  SupportSupervisorRecipientDto,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_RECOVERY_OPERATION } from '../../domain/constants/support-recovery.constant';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import {
  ISupportRecoveryProgressRepository,
  SUPPORT_RECOVERY_PROGRESS_REPOSITORY,
  SupportRecoveryCursorUpdate,
} from '../../domain/interfaces/support-recovery-progress.interface';
import {
  ISupportSupervisorAlertOccurrenceRepository,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import {
  ISupportSupervisorAlertRecoveryReader,
  SUPPORT_SUPERVISOR_ALERT_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-repository.interface';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  ISupportTicketRecoveryReader,
  SUPPORT_TICKET_REPOSITORY,
  SupportTicketDatedCursor,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  IRecoverSupportWorkUseCase,
  SupportWorkRecoveryOptions,
} from '../interfaces/recover-support-work.use-case.interface';
import {
  ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB,
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB,
  ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB,
  IEnqueueSupportAttachmentScanJob,
  IEnqueueSupportRoutingPoolDrainJob,
  IEnqueueSupportSupervisorAlertJob,
  IEnqueueSupportTicketClassificationJob,
  IEnqueueSupportTicketSlaCheckJob,
} from '../interfaces/support-job-queue.interface';
import {
  ISupportSupervisorAlertEligibilityService,
  SUPPORT_SUPERVISOR_ALERT_ELIGIBILITY_SERVICE,
} from '../interfaces/support-supervisor-alert-eligibility.service.interface';
import {
  ISweepSupportTicketLifecycleUseCase,
  SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE,
} from '../interfaces/sweep-support-ticket-lifecycle.use-case.interface';
import { SupportSupervisorAlertDeliveryMapper } from '../mappers/support-supervisor-alert-delivery.mapper';

interface RecoveryRunContext {
  readonly ownerToken: string;
  readonly leaseDurationMs: number;
  readonly pageBudgetPerSource: number;
  leaseActive: boolean;
}

@Injectable()
export class RecoverSupportWorkUseCase implements IRecoverSupportWorkUseCase {
  private readonly _logger = new Logger(RecoverSupportWorkUseCase.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRecoveryReader,
    @Inject(SUPPORT_SUPERVISOR_ALERT_REPOSITORY) private readonly _deliveries: ISupportSupervisorAlertRecoveryReader,
    @Inject(SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY)
    private readonly _occurrences: ISupportSupervisorAlertOccurrenceRepository,
    @Inject(SUPPORT_SUPERVISOR_ALERT_ELIGIBILITY_SERVICE)
    private readonly _alertEligibility: ISupportSupervisorAlertEligibilityService,
    @Inject(SUPPORT_RECOVERY_PROGRESS_REPOSITORY) private readonly _progress: ISupportRecoveryProgressRepository,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportSupervisorRecipientFacade,
    @Inject(ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB)
    private readonly _classification: IEnqueueSupportTicketClassificationJob,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB) private readonly _drain: IEnqueueSupportRoutingPoolDrainJob,
    @Inject(ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB) private readonly _sla: IEnqueueSupportTicketSlaCheckJob,
    @Inject(ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB) private readonly _alerts: IEnqueueSupportSupervisorAlertJob,
    @Inject(SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE) private readonly _lifecycle: ISweepSupportTicketLifecycleUseCase,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages?: ISupportMessageRepository,
    @Inject(ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB) private readonly _attachmentScans?: IEnqueueSupportAttachmentScanJob,
  ) {}

  public async execute({
    pageSize,
    pageBudgetPerSource,
    leaseDurationMs,
    lifecycleLimitPerTransition,
    poolKeys,
  }: SupportWorkRecoveryOptions): Promise<void> {
    if (
      !Number.isSafeInteger(pageSize) ||
      pageSize <= 0 ||
      !Number.isSafeInteger(pageBudgetPerSource) ||
      pageBudgetPerSource <= 0 ||
      !Number.isSafeInteger(leaseDurationMs) ||
      leaseDurationMs <= 0 ||
      !Number.isSafeInteger(lifecycleLimitPerTransition) ||
      lifecycleLimitPerTransition <= 0
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_RECOVERY_LIMITS);
    }

    const lease = await this._progress.tryAcquireLease(new Date(), leaseDurationMs);
    if (!lease) return;

    const run: RecoveryRunContext = {
      ownerToken: lease.ownerToken,
      leaseDurationMs,
      pageBudgetPerSource,
      leaseActive: true,
    };
    const runCutoff = new Date();
    const operation = SUPPORT_RECOVERY_OPERATION;

    try {
      await this._scanDatedTickets(
        run,
        operation.CLASSIFICATION,
        lease.cursors.classification,
        (after) => this._tickets.findPendingClassification(pageSize, after),
        (_ticket, id) => this._classification.enqueueClassification(id),
        (cursor) => ({ source: 'classification', cursor }),
      );
      await this._scanDatedTickets(
        run,
        operation.FIRST_RESPONSE_SLA,
        lease.cursors.firstResponseSla,
        (after) => this._tickets.findDueForFirstResponseBreach(runCutoff, pageSize, after),
        (_ticket, id) => this._sla.enqueueSlaCheck(id),
        (cursor) => ({ source: 'firstResponseSla', cursor }),
      );
      await this._scanDatedTickets(
        run,
        operation.RESOLUTION_SLA,
        lease.cursors.resolutionSla,
        (after) => this._tickets.findDueForResolutionBreach(runCutoff, pageSize, after),
        (_ticket, id) => this._sla.enqueueSlaCheck(id),
        (cursor) => ({ source: 'resolutionSla', cursor }),
      );
      await this._scanIdTickets(
        run,
        operation.AGING,
        lease.cursors.aging,
        (after) => this._tickets.findUnassignedForAgingSweep(pageSize, after),
        async (ticket, id) => {
          if (ticket.isDueForSlaPriorityAging(runCutoff)) await this._sla.enqueueSlaCheck(id);
        },
        (cursor) => ({ source: 'aging', cursor }),
      );
      await this._recoverStoredOccurrences(run, pageSize, lease.cursors.storedOccurrences);
      await this._recoverAlertConditions(run, pageSize, lease.cursors.legacyAlertConditions);
      await this._recoverPendingDeliveries(run, runCutoff, pageSize, lease.cursors.pendingDeliveries);
      await this._recoverPendingAttachmentScans(run, runCutoff, pageSize);

      if (run.leaseActive) {
        await this._attempt(operation.LIFECYCLE_SWEEP, () => this._lifecycle.execute(lifecycleLimitPerTransition));
        for (const poolKey of new Set(poolKeys)) {
          if (!run.leaseActive) break;
          await this._attempt(operation.POOL_DRAIN, () => this._drain.enqueuePoolDrain(poolKey), poolKey);
        }
      }
    } finally {
      await this._attempt(operation.LIFECYCLE_SWEEP, () => this._progress.releaseLease(lease.ownerToken, new Date()));
    }
  }

  private async _scanDatedTickets(
    run: RecoveryRunContext,
    operation: string,
    initialCursor: SupportTicketDatedCursor | null,
    readPage: (
      after?: SupportTicketDatedCursor,
    ) => Promise<{ candidates: SupportTicket[]; nextCursor: SupportTicketDatedCursor | null }>,
    schedule: (ticket: SupportTicket, id: string) => Promise<void>,
    toUpdate: (cursor: SupportTicketDatedCursor | null) => SupportRecoveryCursorUpdate,
  ): Promise<void> {
    await this._scanBounded<
      SupportTicketDatedCursor,
      { candidates: SupportTicket[]; nextCursor: SupportTicketDatedCursor | null }
    >(
      run,
      operation,
      initialCursor,
      readPage,
      (page) => page.nextCursor,
      async (page) => {
        for (const ticket of page.candidates) {
          const ticketId = ticket.id;
          if (ticketId) await this._attempt(operation, () => schedule(ticket, ticketId), ticketId);
        }
      },
      toUpdate,
    );
  }

  private async _scanIdTickets(
    run: RecoveryRunContext,
    operation: string,
    initialCursor: string | null,
    readPage: (after?: string) => Promise<{ candidates: SupportTicket[]; nextCursor: string | null }>,
    schedule: (ticket: SupportTicket, id: string) => Promise<void>,
    toUpdate: (cursor: string | null) => SupportRecoveryCursorUpdate,
  ): Promise<void> {
    await this._scanBounded<string, { candidates: SupportTicket[]; nextCursor: string | null }>(
      run,
      operation,
      initialCursor,
      readPage,
      (page) => page.nextCursor,
      async (page) => {
        for (const ticket of page.candidates) {
          const ticketId = ticket.id;
          if (ticketId) await this._attempt(operation, () => schedule(ticket, ticketId), ticketId);
        }
      },
      toUpdate,
    );
  }

  private async _recoverStoredOccurrences(
    run: RecoveryRunContext,
    pageSize: number,
    initialCursor: string | null,
  ): Promise<void> {
    const operation = SUPPORT_RECOVERY_OPERATION.STORED_OCCURRENCES;
    await this._scanBounded(
      run,
      operation,
      initialCursor,
      (after) => this._occurrences.findOccurrencesPage(pageSize, after),
      (page) => page.nextCursor,
      async (page) => {
        const ticketIds = new Set(page.occurrences.map((occurrence) => occurrence.ticketId));
        for (const ticketId of ticketIds) {
          await this._attempt(
            operation,
            async () => {
              if (await this._alertEligibility.hasOutstandingAlerts(ticketId)) {
                await this._alerts.enqueueSupervisorAlert(ticketId);
              }
            },
            ticketId,
          );
        }
      },
      (cursor) => ({ source: 'storedOccurrences', cursor }),
    );
  }

  private async _recoverPendingAttachmentScans(
    run: RecoveryRunContext,
    cutoffDate: Date,
    pageSize: number,
  ): Promise<void> {
    if (!run.leaseActive || !this._messages || !this._attachmentScans) {
      return;
    }

    const pendingScans = await this._messages.findPendingAttachmentScans(cutoffDate, pageSize);
    for (const record of pendingScans) {
      if (!run.leaseActive) break;
      await this._attempt(
        SUPPORT_RECOVERY_OPERATION.ATTACHMENT_SCAN,
        () => this._attachmentScans!.enqueueAttachmentScan(record.ticketId, record.messageId),
        record.messageId,
      );
    }
  }

  private async _recoverAlertConditions(
    run: RecoveryRunContext,
    pageSize: number,
    initialCursor: string | null,
  ): Promise<void> {
    const recipientsByScope = new Map<boolean, Promise<SupportSupervisorRecipientDto[]>>();
    await this._scanIdTickets(
      run,
      SUPPORT_RECOVERY_OPERATION.ALERT_CONDITIONS,
      initialCursor,
      (after) => this._tickets.findSupervisorAlertRecoveryCandidates(pageSize, after),
      async (ticket, ticketId) => {
        const occurrences = ticket.getSupervisorAlertOccurrences();
        if (occurrences.length === 0) return;
        const safety = ticket.requiresSafetyOversightForSupervisorAlerts();
        let recipients = recipientsByScope.get(safety);
        if (!recipients) {
          recipients = this._admins.getSupportSupervisorRecipients(safety);
          recipientsByScope.set(safety, recipients);
        }
        for (const recipient of await recipients) {
          for (const occurrence of occurrences) {
            const key = SupportSupervisorAlertDeliveryMapper.toDeliveryKey(ticketId, occurrence, recipient.id);
            if (!(await this._deliveries.hasDelivery(key))) {
              await this._alerts.enqueueSupervisorAlert(ticketId);
              return;
            }
          }
        }
      },
      (cursor) => ({ source: 'legacyAlertConditions', cursor }),
    );
  }

  private async _recoverPendingDeliveries(
    run: RecoveryRunContext,
    now: Date,
    limit: number,
    initialCursor: string | null,
  ): Promise<void> {
    const operation = SUPPORT_RECOVERY_OPERATION.PENDING_DELIVERIES;
    await this._scanBounded(
      run,
      operation,
      initialCursor,
      (afterDeliveryId) => this._deliveries.findPendingDeliveries({ now, limit, afterDeliveryId }),
      (page) => page.nextCursor,
      async (page) => {
        const ticketIds = new Set(page.deliveries.map((delivery) => delivery.ticketId));
        for (const ticketId of ticketIds) {
          await this._attempt(operation, () => this._alerts.enqueueSupervisorAlert(ticketId), ticketId);
        }
      },
      (cursor) => ({ source: 'pendingDeliveries', cursor }),
    );
  }

  private async _scanBounded<Cursor, Page>(
    run: RecoveryRunContext,
    operation: string,
    initialCursor: Cursor | null,
    readPage: (after?: Cursor) => Promise<Page>,
    getNextCursor: (page: Page) => Cursor | null,
    processPage: (page: Page) => Promise<void>,
    toUpdate: (cursor: Cursor | null) => SupportRecoveryCursorUpdate,
  ): Promise<void> {
    let cursor = initialCursor;
    for (let pageIndex = 0; pageIndex < run.pageBudgetPerSource && run.leaseActive; pageIndex += 1) {
      if (!(await this._renewLease(run, operation))) break;

      let page: Page;
      try {
        page = await readPage(cursor ?? undefined);
      } catch {
        this._logger.warn(SUPPORT_ERROR_MESSAGES.RECOVERY_OPERATION_FAILED(operation));
        break;
      }

      await processPage(page);

      const nextCursor = getNextCursor(page);
      if (nextCursor !== null || cursor !== null) {
        if (!(await this._checkpoint(run, operation, toUpdate(nextCursor)))) break;
      }
      cursor = nextCursor;
      if (cursor === null) break;
    }
  }

  private async _renewLease(run: RecoveryRunContext, operation: string): Promise<boolean> {
    try {
      const renewed = await this._progress.renewLease(run.ownerToken, new Date(), run.leaseDurationMs);
      if (renewed) return true;
    } catch {
      this._logger.warn(SUPPORT_ERROR_MESSAGES.RECOVERY_OPERATION_FAILED(operation));
    }
    run.leaseActive = false;
    return false;
  }

  private async _checkpoint(
    run: RecoveryRunContext,
    operation: string,
    update: SupportRecoveryCursorUpdate,
  ): Promise<boolean> {
    try {
      const saved = await this._progress.checkpointCursor(run.ownerToken, new Date(), update);
      if (saved) return true;
    } catch {
      this._logger.warn(SUPPORT_ERROR_MESSAGES.RECOVERY_OPERATION_FAILED(operation));
    }
    run.leaseActive = false;
    return false;
  }

  private async _attempt(operation: string, work: () => Promise<unknown>, reference?: string): Promise<void> {
    try {
      await work();
    } catch {
      this._logger.warn(SUPPORT_ERROR_MESSAGES.RECOVERY_OPERATION_FAILED(operation, reference));
    }
  }
}
