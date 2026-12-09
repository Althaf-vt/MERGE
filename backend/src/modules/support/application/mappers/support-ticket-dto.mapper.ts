import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { ClassificationSource } from '../../domain/enums/support.enums';
import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';

export class SupportTicketDtoMapper {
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
