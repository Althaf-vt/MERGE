import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  EMAIL_SERVICE,
  ISupportSupervisorAlertEmailSender,
} from '../../../../shared/domain/interfaces/email-service.interface';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportSupervisorRecipientFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportSupervisorAlertCondition } from '../../domain/enums/support-supervisor-alert.enum';
import {
  ISupportSupervisorAlertOccurrenceRepository,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import {
  ISupportSupervisorAlertRepository,
  SUPPORT_SUPERVISOR_ALERT_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-repository.interface';
import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertOccurrence,
} from '../../domain/interfaces/support-supervisor-alert.types';
import {
  ISupportTicketReader,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  INotifySupportSupervisorsUseCase,
  SupportSupervisorNotificationOptions,
} from '../interfaces/notify-support-supervisors.use-case.interface';
import { SupportSupervisorAlertDeliveryMapper } from '../mappers/support-supervisor-alert-delivery.mapper';

@Injectable()
export class NotifySupportSupervisorsUseCase implements INotifySupportSupervisorsUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketReader,
    @Inject(SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY)
    private readonly _occurrences: ISupportSupervisorAlertOccurrenceRepository,
    @Inject(SUPPORT_SUPERVISOR_ALERT_REPOSITORY) private readonly _deliveries: ISupportSupervisorAlertRepository,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportSupervisorRecipientFacade,
    @Inject(EMAIL_SERVICE) private readonly _email: ISupportSupervisorAlertEmailSender,
  ) {}

  public async execute(ticketId: string, options: SupportSupervisorNotificationOptions): Promise<void> {
    const { pendingPageSize, claimDurationMs } = options;
    if (
      !Number.isSafeInteger(pendingPageSize) ||
      pendingPageSize <= 0 ||
      !Number.isSafeInteger(claimDurationMs) ||
      claimDurationMs <= 0
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_SUPERVISOR_ALERT_OPTIONS);
    }

    const ticket = await this._tickets.findById(ticketId);
    if (!ticket?.id) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);

    const requiresSafetyOversight = ticket.requiresSafetyOversightForSupervisorAlerts();
    const recipients = await this._admins.getSupportSupervisorRecipients(requiresSafetyOversight);
    const storedOccurrences = await this._occurrences.findByTicketId(ticket.id);
    const occurrences = this._mergeOccurrences(storedOccurrences, ticket.getSupervisorAlertOccurrences());
    const hasP0Occurrence = occurrences.some(
      (occurrence) => occurrence.condition === SupportSupervisorAlertCondition.P0_ESCALATION,
    );
    let safetyRecipients = requiresSafetyOversight ? recipients : undefined;
    if (!safetyRecipients && hasP0Occurrence) {
      safetyRecipients = await this._admins.getSupportSupervisorRecipients(true);
    }

    for (const occurrence of occurrences) {
      const targetRecipients =
        occurrence.condition === SupportSupervisorAlertCondition.P0_ESCALATION
          ? (safetyRecipients ?? recipients)
          : recipients;
      for (const recipient of targetRecipients) {
        const key = SupportSupervisorAlertDeliveryMapper.toDeliveryKey(ticket.id, occurrence, recipient.id);
        await this._deliveries.ensureDelivery(key);
      }
    }
    let failure: Error | undefined;
    let cursor: string | null = null;
    const scanStartedAt = new Date();
    do {
      const { deliveries, nextCursor } = await this._deliveries.findPendingDeliveries({
        now: scanStartedAt,
        limit: pendingPageSize,
        ticketId: ticket.id,
        afterDeliveryId: cursor ?? undefined,
      });
      for (const delivery of deliveries) {
        const isP0Escalation = delivery.condition === SupportSupervisorAlertCondition.P0_ESCALATION;
        try {
          if (isP0Escalation && !safetyRecipients) {
            safetyRecipients = await this._admins.getSupportSupervisorRecipients(true);
          }
          const eligibleRecipients = isP0Escalation ? safetyRecipients : recipients;
          const recipient = eligibleRecipients?.find((candidate) => candidate.id === delivery.recipientAdminId);
          if (recipient) await this._deliver(delivery, recipient.email, ticket.ticketCode, claimDurationMs);
        } catch (error: unknown) {
          failure ??=
            error instanceof Error
              ? error
              : new DomainException(
                  ErrorCode.INTERNAL_SERVER_ERROR,
                  SUPPORT_ERROR_MESSAGES.SUPERVISOR_ALERT_DELIVERY_INCOMPLETE,
                );
        }
      }
      cursor = nextCursor;
    } while (cursor !== null);
    if (failure) throw failure;
  }

  private async _deliver(
    key: SupportSupervisorAlertDeliveryKey,
    email: string,
    ticketReference: string,
    claimDurationMs: number,
  ): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + claimDurationMs);
    const claimToken = await this._deliveries.claimDelivery(key, now, expiresAt);
    if (!claimToken) return;

    await this._email.sendSupportSupervisorAlertEmail(email, ticketReference);
    if (!(await this._deliveries.acknowledgeDelivery(key, claimToken, new Date()))) {
      throw new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.SUPERVISOR_ALERT_ACKNOWLEDGEMENT_FAILED);
    }
  }

  private _mergeOccurrences(
    stored: readonly SupportSupervisorAlertOccurrence[],
    current: readonly SupportSupervisorAlertOccurrence[],
  ): SupportSupervisorAlertOccurrence[] {
    const merged = new Map<string, SupportSupervisorAlertOccurrence>();
    for (const occurrence of [...stored, ...current]) {
      const identity = `${occurrence.condition}:${occurrence.episodeKey}`;
      if (!merged.has(identity)) {
        merged.set(identity, { condition: occurrence.condition, episodeKey: occurrence.episodeKey });
      }
    }
    return [...merged.values()];
  }
}
