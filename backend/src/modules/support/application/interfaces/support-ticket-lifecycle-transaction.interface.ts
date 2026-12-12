import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

export const SUPPORT_TICKET_LIFECYCLE_TRANSACTION = 'SUPPORT_TICKET_LIFECYCLE_TRANSACTION';

export type SupportTicketLifecycleTransition = (ticket: SupportTicket) => void | Promise<void>;

export interface ISupportTicketLifecycleTransaction {
  applyTransition(
    ticketId: string,
    transition: SupportTicketLifecycleTransition,
  ): Promise<SupportTicketLifecycleResult>;
}
