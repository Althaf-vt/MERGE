import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

export const RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE = 'RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE';

export interface IResumeSupportTicketFromUserReplyUseCase {
  execute(ticketId: string): Promise<SupportTicketLifecycleResult>;
}
