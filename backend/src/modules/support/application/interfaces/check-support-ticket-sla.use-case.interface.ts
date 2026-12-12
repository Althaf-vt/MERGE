export const CHECK_SUPPORT_TICKET_SLA_USE_CASE = 'CHECK_SUPPORT_TICKET_SLA_USE_CASE';

export interface SupportTicketSlaCheckResult {
  readonly ticketId: string;
  readonly version: number;
  readonly firstResponseBreached: boolean;
  readonly resolutionBreached: boolean;
  readonly priorityAged: boolean;
}

export interface ICheckSupportTicketSlaUseCase {
  execute(ticketId: string, now?: Date): Promise<SupportTicketSlaCheckResult>;
}
