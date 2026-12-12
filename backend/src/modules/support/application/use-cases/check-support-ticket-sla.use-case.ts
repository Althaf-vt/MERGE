import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_SLA_ACTIVITIES } from '../../domain/constants/support-sla-activity.constant';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportSenderType } from '../../domain/enums/support.enums';
import {
  ISupportSupervisorAlertOccurrenceRepository,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import {
  ISupportTicketActivityWriter,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportVersionedTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
} from '../../domain/interfaces/support-transaction.interface';
import {
  ICheckSupportTicketSlaUseCase,
  SupportTicketSlaCheckResult,
} from '../interfaces/check-support-ticket-sla.use-case.interface';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';

@Injectable()
export class CheckSupportTicketSlaUseCase implements ICheckSupportTicketSlaUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportVersionedTicketRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY) private readonly _activities: ISupportTicketActivityWriter,
    @Inject(SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY)
    private readonly _occurrences: ISupportSupervisorAlertOccurrenceRepository,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
  ) {}

  public async execute(ticketId: string, now: Date = new Date()): Promise<SupportTicketSlaCheckResult> {
    return this._transactions.runInTransaction(async (session) => {
      const ticket = await this._tickets.findById(ticketId, session);
      if (!ticket?.id) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);

      const expectedVersion = ticket.version;
      const breaches = ticket.recordSlaBreaches(now);
      const priorityAged = ticket.applySlaPriorityAging(now);
      if (!breaches.firstResponseBreached && !breaches.resolutionBreached && !priorityAged) {
        return SupportTicketDtoMapper.toSlaCheckResult(ticket, breaches, priorityAged);
      }

      const saved = await this._tickets.saveWithOptimisticLock(ticket, expectedVersion, session);
      const activity = { ticketId: ticket.id, actorType: SupportSenderType.SYSTEM, now };
      if (breaches.firstResponseBreached) {
        await this._activities.append(
          SupportTicketActivity.create({ ...activity, ...SUPPORT_SLA_ACTIVITIES.FIRST_RESPONSE_BREACHED }),
          session,
        );
      }
      if (breaches.resolutionBreached) {
        await this._activities.append(
          SupportTicketActivity.create({ ...activity, ...SUPPORT_SLA_ACTIVITIES.RESOLUTION_BREACHED }),
          session,
        );
      }
      if (priorityAged) {
        await this._activities.append(
          SupportTicketActivity.create({ ...activity, ...SUPPORT_SLA_ACTIVITIES.PRIORITY_AGED }),
          session,
        );
      }
      for (const occurrence of saved.getRecordedBreachAlertOccurrences(breaches)) {
        await this._occurrences.recordOccurrence({ ticketId: ticket.id, ...occurrence }, now, session);
      }
      return SupportTicketDtoMapper.toSlaCheckResult(saved, breaches, priorityAged);
    });
  }
}
