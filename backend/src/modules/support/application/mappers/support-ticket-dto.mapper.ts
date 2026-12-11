import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { ClassificationSource, SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';
import { ManualSupportTicketAssignmentResult } from '../interfaces/assign-support-ticket-manually.use-case.interface';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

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
      priority: ticket.priority,
      isEscalated: ticket.isEscalated,
      requiresSupervisorAlert,
      source,
    };
  }
}
