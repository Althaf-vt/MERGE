import { SupportTicketActivity } from '../entities/support-ticket-activity.entity';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_TICKET_ACTIVITY_REPOSITORY = 'SUPPORT_TICKET_ACTIVITY_REPOSITORY';

export interface ISupportTicketActivityRepository {
  append(activity: SupportTicketActivity, session?: SupportTransactionSession): Promise<SupportTicketActivity>;
  findById(activityId: string): Promise<SupportTicketActivity | null>;
  findByTicketId(ticketId: string): Promise<SupportTicketActivity[]>;
}
