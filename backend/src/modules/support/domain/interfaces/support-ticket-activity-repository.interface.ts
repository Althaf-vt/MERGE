import { SupportTicketActivity } from '../entities/support-ticket-activity.entity';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_TICKET_ACTIVITY_REPOSITORY = 'SUPPORT_TICKET_ACTIVITY_REPOSITORY';

export interface ISupportTicketActivityWriter {
  append(activity: SupportTicketActivity, session?: SupportTransactionSession): Promise<SupportTicketActivity>;
}

export interface ISupportTicketActivityRepository extends ISupportTicketActivityWriter {
  findById(activityId: string): Promise<SupportTicketActivity | null>;
  findByTicketId(ticketId: string): Promise<SupportTicketActivity[]>;
}
