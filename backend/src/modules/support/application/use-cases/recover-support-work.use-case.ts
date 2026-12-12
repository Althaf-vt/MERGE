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
  ISupportSupervisorAlertRecoveryReader,
  SUPPORT_SUPERVISOR_ALERT_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-repository.interface';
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
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB,
  ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB,
  IEnqueueSupportRoutingPoolDrainJob,
  IEnqueueSupportSupervisorAlertJob,
  IEnqueueSupportTicketClassificationJob,
  IEnqueueSupportTicketSlaCheckJob,
} from '../interfaces/support-job-queue.interface';
import {
  ISweepSupportTicketLifecycleUseCase,
  SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE,
} from '../interfaces/sweep-support-ticket-lifecycle.use-case.interface';
import { SupportSupervisorAlertDeliveryMapper } from '../mappers/support-supervisor-alert-delivery.mapper';

@Injectable()
export class RecoverSupportWorkUseCase implements IRecoverSupportWorkUseCase {
  private readonly _logger = new Logger(RecoverSupportWorkUseCase.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRecoveryReader,
    @Inject(SUPPORT_SUPERVISOR_ALERT_REPOSITORY) private readonly _deliveries: ISupportSupervisorAlertRecoveryReader,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportSupervisorRecipientFacade,
    @Inject(ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB)
    private readonly _classification: IEnqueueSupportTicketClassificationJob,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB) private readonly _drain: IEnqueueSupportRoutingPoolDrainJob,
    @Inject(ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB) private readonly _sla: IEnqueueSupportTicketSlaCheckJob,
    @Inject(ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB) private readonly _alerts: IEnqueueSupportSupervisorAlertJob,
    @Inject(SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE) private readonly _lifecycle: ISweepSupportTicketLifecycleUseCase,
  ) {}

  public async execute({ pageSize, lifecycleLimitPerTransition, poolKeys }: SupportWorkRecoveryOptions): Promise<void> {
    if (
      !Number.isSafeInteger(pageSize) ||
      pageSize <= 0 ||
      !Number.isSafeInteger(lifecycleLimitPerTransition) ||
      lifecycleLimitPerTransition <= 0
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_RECOVERY_LIMITS);
    }

    const now = new Date();
    const operation = SUPPORT_RECOVERY_OPERATION;
    await Promise.all([
      this._scanTickets<SupportTicketDatedCursor>(
        operation.CLASSIFICATION,
        (after) => this._tickets.findPendingClassification(pageSize, after),
        (_ticket, id) => this._classification.enqueueClassification(id),
      ),
      this._scanTickets<SupportTicketDatedCursor>(
        operation.FIRST_RESPONSE_SLA,
        (after) => this._tickets.findDueForFirstResponseBreach(now, pageSize, after),
        (_ticket, id) => this._sla.enqueueSlaCheck(id),
      ),
      this._scanTickets<SupportTicketDatedCursor>(
        operation.RESOLUTION_SLA,
        (after) => this._tickets.findDueForResolutionBreach(now, pageSize, after),
        (_ticket, id) => this._sla.enqueueSlaCheck(id),
      ),
      this._scanTickets<string>(
        operation.AGING,
        (after) => this._tickets.findUnassignedForAgingSweep(pageSize, after),
        async (ticket, id) => {
          if (ticket.isDueForSlaPriorityAging(now)) await this._sla.enqueueSlaCheck(id);
        },
      ),
      this._recoverAlertConditions(pageSize),
      this._attempt(operation.PENDING_DELIVERIES, () => this._recoverPendingDeliveries(now, pageSize)),
      this._attempt(operation.LIFECYCLE_SWEEP, () => this._lifecycle.execute(lifecycleLimitPerTransition)),
      ...Array.from(new Set(poolKeys), (poolKey) =>
        this._attempt(operation.POOL_DRAIN, () => this._drain.enqueuePoolDrain(poolKey), poolKey),
      ),
    ]);
  }

  private async _scanTickets<Cursor>(
    operation: string,
    readPage: (after?: Cursor) => Promise<{ candidates: SupportTicket[]; nextCursor: Cursor | null }>,
    schedule: (ticket: SupportTicket, id: string) => Promise<void>,
  ): Promise<void> {
    await this._attempt(operation, async () => {
      let cursor: Cursor | null = null;
      do {
        const page = await readPage(cursor ?? undefined);
        for (const ticket of page.candidates) {
          const ticketId = ticket.id;
          if (ticketId) await this._attempt(operation, () => schedule(ticket, ticketId), ticketId);
        }
        cursor = page.nextCursor;
      } while (cursor !== null);
    });
  }

  private _recoverAlertConditions(pageSize: number): Promise<void> {
    const recipientsByScope = new Map<boolean, Promise<SupportSupervisorRecipientDto[]>>();
    return this._scanTickets<string>(
      SUPPORT_RECOVERY_OPERATION.ALERT_CONDITIONS,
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
    );
  }

  private async _recoverPendingDeliveries(now: Date, limit: number): Promise<void> {
    let cursor: string | null = null;
    do {
      const page = await this._deliveries.findPendingDeliveries({ now, limit, afterDeliveryId: cursor ?? undefined });
      const ticketIds = new Set<string>();
      for (const delivery of page.deliveries) ticketIds.add(delivery.ticketId);
      for (const ticketId of ticketIds) {
        await this._attempt(
          SUPPORT_RECOVERY_OPERATION.PENDING_DELIVERIES,
          () => this._alerts.enqueueSupervisorAlert(ticketId),
          ticketId,
        );
      }
      cursor = page.nextCursor;
    } while (cursor !== null);
  }

  private async _attempt(operation: string, work: () => Promise<unknown>, reference?: string): Promise<void> {
    try {
      await work();
    } catch {
      this._logger.warn(SUPPORT_ERROR_MESSAGES.RECOVERY_OPERATION_FAILED(operation, reference));
    }
  }
}
