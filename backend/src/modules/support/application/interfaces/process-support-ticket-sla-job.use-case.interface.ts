export const PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE = 'PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE';

export interface IProcessSupportTicketSlaJobUseCase {
  execute(ticketId: string): Promise<void>;
}
