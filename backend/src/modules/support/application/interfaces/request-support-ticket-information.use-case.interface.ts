import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

export const REQUEST_SUPPORT_TICKET_INFORMATION_USE_CASE = 'REQUEST_SUPPORT_TICKET_INFORMATION_USE_CASE';

export interface IRequestSupportTicketInformationUseCase {
  execute(ticketId: string): Promise<SupportTicketLifecycleResult>;
}
