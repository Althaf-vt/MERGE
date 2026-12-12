import { Inject, Injectable } from '@nestjs/common';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportSupervisorRecipientFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SupportSupervisorAlertCondition } from '../../domain/enums/support-supervisor-alert.enum';
import {
  ISupportSupervisorAlertOccurrenceRepository,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import {
  ISupportSupervisorAlertRecoveryReader,
  SUPPORT_SUPERVISOR_ALERT_REPOSITORY,
} from '../../domain/interfaces/support-supervisor-alert-repository.interface';
import { SupportSupervisorAlertOccurrence } from '../../domain/interfaces/support-supervisor-alert.types';
import {
  ISupportTicketReader,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { ISupportSupervisorAlertEligibilityService } from '../interfaces/support-supervisor-alert-eligibility.service.interface';
import { SupportSupervisorAlertDeliveryMapper } from '../mappers/support-supervisor-alert-delivery.mapper';

@Injectable()
export class SupportSupervisorAlertEligibilityService implements ISupportSupervisorAlertEligibilityService {
  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketReader,
    @Inject(SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY)
    private readonly _occurrences: ISupportSupervisorAlertOccurrenceRepository,
    @Inject(SUPPORT_SUPERVISOR_ALERT_REPOSITORY) private readonly _deliveries: ISupportSupervisorAlertRecoveryReader,
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportSupervisorRecipientFacade,
  ) {}

  public async hasOutstandingAlerts(ticketId: string): Promise<boolean> {
    const ticket = await this._tickets.findById(ticketId);
    if (!ticket?.id) return false;

    const stored = await this._occurrences.findByTicketId(ticket.id);
    const occurrences = this._mergeOccurrences(stored, ticket.getSupervisorAlertOccurrences());
    if (occurrences.length === 0) return false;

    const requiresSafetyOversight = ticket.requiresSafetyOversightForSupervisorAlerts();
    const standardRecipients = await this._admins.getSupportSupervisorRecipients(requiresSafetyOversight);
    const hasP0Occurrence = occurrences.some(
      (occurrence) => occurrence.condition === SupportSupervisorAlertCondition.P0_ESCALATION,
    );
    const safetyRecipients =
      !requiresSafetyOversight && hasP0Occurrence
        ? await this._admins.getSupportSupervisorRecipients(true)
        : standardRecipients;

    for (const occurrence of occurrences) {
      const recipients =
        occurrence.condition === SupportSupervisorAlertCondition.P0_ESCALATION ? safetyRecipients : standardRecipients;
      for (const recipient of recipients) {
        const key = SupportSupervisorAlertDeliveryMapper.toDeliveryKey(ticket.id, occurrence, recipient.id);
        if (await this._deliveries.hasOutstandingDelivery(key)) return true;
      }
    }

    return false;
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
