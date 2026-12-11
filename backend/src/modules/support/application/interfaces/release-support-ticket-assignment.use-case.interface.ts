import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';

export const RELEASE_SUPPORT_TICKET_ASSIGNMENT_USE_CASE = 'RELEASE_SUPPORT_TICKET_ASSIGNMENT_USE_CASE';

export interface IReleaseSupportTicketAssignmentUseCase {
  execute(ticketId: string): Promise<SupportTicketLifecycleResult>;
}
