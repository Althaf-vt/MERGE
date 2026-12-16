import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SupportUserActivityTicketDto } from '../interfaces/support-user-activity-facade.interface';

export class SupportUserActivityFacadeMapper {
  public static toDto(ticket: SupportTicket): SupportUserActivityTicketDto {
    return {
      id: ticket.id ?? '',
      ticketCode: ticket.ticketCode,
      subject: ticket.subject,
      category: ticket.classification.category ?? null,
      priority: ticket.priority,
      status: ticket.status,
      submissionChannel: ticket.submissionChannel,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  public static toDtoList(tickets: SupportTicket[]): SupportUserActivityTicketDto[] {
    return tickets.map((ticket) => SupportUserActivityFacadeMapper.toDto(ticket));
  }
}
