import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { ClassificationSource, SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';
import { SupportTicketSlaBreachChanges } from '../../domain/interfaces/support-ticket.types';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { ManualSupportTicketAssignmentResult } from '../interfaces/assign-support-ticket-manually.use-case.interface';
import { SupportTicketSlaCheckResult } from '../interfaces/check-support-ticket-sla.use-case.interface';

export class SupportTicketDtoMapper {
  public static toManualAssignmentResult(ticket: SupportTicket): ManualSupportTicketAssignmentResult {
    return { ticketId: ticket.id ?? '', assignment: ticket.assignment.toJSON(), version: ticket.version };
  }

  public static toLifecycleResult(
    ticket: SupportTicket,
    drainPool: SupportRoutingPoolKey | null,
  ): SupportTicketLifecycleResult {
    return {
      ticketId: ticket.id ?? '',
      status: ticket.status,
      assignment: ticket.assignment.toJSON(),
      version: ticket.version,
      drainPool,
    };
  }

  public static toClassificationResult(
    ticket: SupportTicket,
    requiresSupervisorAlert: boolean,
    source: ClassificationSource | null,
  ): ClassifyTicketResult {
    return {
      ticketId: ticket.id ?? '',
      classificationStatus: ticket.classification.status,
      topic: ticket.classification.topic,
      category: ticket.classification.category,
      routingPool: ticket.classification.routingPool,
      roundRobinPool: ticket.getRoundRobinRoutingPool(),
      priority: ticket.priority,
      isEscalated: ticket.isEscalated,
      requiresSupervisorAlert,
      source,
    };
  }

  public static toSlaCheckResult(
    ticket: SupportTicket,
    breaches: SupportTicketSlaBreachChanges,
    priorityAged: boolean,
  ): SupportTicketSlaCheckResult {
    return {
      ticketId: ticket.id ?? '',
      version: ticket.version,
      firstResponseBreached: breaches.firstResponseBreached,
      resolutionBreached: breaches.resolutionBreached,
      priorityAged,
    };
  }
}
