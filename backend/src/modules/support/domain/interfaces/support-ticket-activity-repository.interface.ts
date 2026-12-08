import { SupportTicketActivity } from '../entities/support-ticket-activity.entity';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_TICKET_ACTIVITY_REPOSITORY = 'SUPPORT_TICKET_ACTIVITY_REPOSITORY';

export interface ISupportTicketActivityRepository {
  append(activity: SupportTicketActivity, session?: SupportTransactionSession): Promise<SupportTicketActivity>;
  findByTicketId(ticketId: string): Promise<SupportTicketActivity[]>;
}
