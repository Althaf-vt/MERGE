import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ISupportSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SUPPORT_TIMED_LIFECYCLE_SUMMARIES, SUPPORT_TIME_MS } from '../../domain/constants/support.constants';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SupportActivityType, SupportSenderType } from '../../domain/enums/support.enums';
import {
  ISupportTicketActivityWriter,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportTicketLifecycleSweepRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
} from '../../domain/interfaces/support-transaction.interface';
import {
  ISweepSupportTicketLifecycleUseCase,
  SupportTicketLifecycleSweepResult,
} from '../interfaces/sweep-support-ticket-lifecycle.use-case.interface';

@Injectable()
export class SweepSupportTicketLifecycleUseCase implements ISweepSupportTicketLifecycleUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketLifecycleSweepRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY) private readonly _activities: ISupportTicketActivityWriter,
    @Inject(SUPPORT_TRANSACTION_RUNNER) private readonly _transactions: ISupportTransactionRunner,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: ISupportSettingsFacade,
  ) {}

  public async execute(limitPerTransition: number): Promise<SupportTicketLifecycleSweepResult> {
    if (!Number.isSafeInteger(limitPerTransition) || limitPerTransition <= 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_LIFECYCLE_SWEEP_LIMIT);
    }
    const policy = await this._settings.getSupportPolicy();
    const now = new Date();
    const resolveCutoff = new Date(
      now.getTime() - policy.supportWaitingForUserAutoResolveDays * SUPPORT_TIME_MS.MS_PER_DAY,
    );
    const closeCutoff = new Date(now.getTime() - policy.supportResolvedAutoCloseDays * SUPPORT_TIME_MS.MS_PER_DAY);
    const [waiting, resolved] = await Promise.all([
      this._tickets.findWaitingForUserAutoResolve(resolveCutoff, limitPerTransition),
      this._tickets.findResolvedForAutoClose(closeCutoff, limitPerTransition),
    ]);

    let resolvedCount = 0;
    let closedCount = 0;
    for (const ticket of waiting) {
      if (
        ticket.resolveAfterUserInactivity(resolveCutoff, now) &&
        (await this._persistTransition(
          ticket,
          SupportActivityType.TICKET_RESOLVED,
          SUPPORT_TIMED_LIFECYCLE_SUMMARIES.RESOLVED_FOR_INACTIVITY,
        ))
      ) {
        resolvedCount += 1;
      }
    }
    for (const ticket of resolved) {
      if (
        ticket.closeAfterResolutionTimeout(closeCutoff, now) &&
        (await this._persistTransition(
          ticket,
          SupportActivityType.TICKET_CLOSED,
          SUPPORT_TIMED_LIFECYCLE_SUMMARIES.CLOSED_AFTER_RESOLUTION,
        ))
      ) {
        closedCount += 1;
      }
    }
    return { resolvedCount, closedCount };
  }

  private async _persistTransition(
    ticket: SupportTicket,
    activityType: SupportActivityType,
    summary: string,
  ): Promise<boolean> {
    const { id: ticketId, version } = ticket;
    if (!ticketId) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    try {
      await this._transactions.runInTransaction(async (session) => {
        const savedTicket = await this._tickets.saveWithOptimisticLock(ticket, version, session);
        await this._activities.append(
          SupportTicketActivity.create({
            ticketId,
            activityType,
            actorType: SupportSenderType.SYSTEM,
            summary,
            now: savedTicket.updatedAt,
          }),
          session,
        );
      });
      return true;
    } catch (error: unknown) {
      if (
        error instanceof DomainException &&
        error.code === ErrorCode.CONFLICT &&
        error.message === SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT
      ) {
        return false;
      }
      throw error;
    }
  }
}
