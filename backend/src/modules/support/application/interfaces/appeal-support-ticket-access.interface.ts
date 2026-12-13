import { SupportTicket } from '../../domain/entities/support-ticket.entity';

export const APPEAL_SUPPORT_TICKET_ACCESS_SERVICE = 'APPEAL_SUPPORT_TICKET_ACCESS_SERVICE';

export interface IAppealSupportTicketAccessService {
  getAuthorizedTicket(ticketCode: string, trackingToken: string): Promise<SupportTicket>;
}
