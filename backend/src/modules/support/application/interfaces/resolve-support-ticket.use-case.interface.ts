import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

export const RESOLVE_SUPPORT_TICKET_USE_CASE = 'RESOLVE_SUPPORT_TICKET_USE_CASE';

export interface IResolveSupportTicketUseCase {
  execute(ticketId: string, resolutionSummary: string): Promise<SupportTicketLifecycleResult>;
}
