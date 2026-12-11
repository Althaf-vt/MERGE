import { TicketAssignmentSnapshot } from '../../domain/interfaces/ticket-assignment.types';

export const ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE = 'ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE';

export interface AssignSupportTicketManuallyCommand {
  readonly ticketId: string;
  readonly actorId: string;
  readonly assigneeId: string;
  readonly force?: boolean;
  readonly reason?: string;
}

export interface ManualSupportTicketAssignmentResult {
  readonly ticketId: string;
  readonly assignment: TicketAssignmentSnapshot;
  readonly version: number;
}

export interface IAssignSupportTicketManuallyUseCase {
  execute(command: AssignSupportTicketManuallyCommand): Promise<ManualSupportTicketAssignmentResult>;
}
