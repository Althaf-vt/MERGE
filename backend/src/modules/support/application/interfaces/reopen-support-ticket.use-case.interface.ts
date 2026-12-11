import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

export const REOPEN_SUPPORT_TICKET_USE_CASE = 'REOPEN_SUPPORT_TICKET_USE_CASE';

export interface IReopenSupportTicketUseCase {
  execute(ticketId: string): Promise<SupportTicketLifecycleResult>;
}
