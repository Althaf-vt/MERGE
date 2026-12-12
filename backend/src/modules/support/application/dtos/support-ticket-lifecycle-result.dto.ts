import { SupportRoutingPoolKey, TicketStatus } from '../../domain/enums/support.enums';
import { TicketAssignmentSnapshot } from '../../domain/interfaces/ticket-assignment.types';

export interface SupportTicketLifecycleResult {
  readonly ticketId: string;
  readonly status: TicketStatus;
  readonly assignment: TicketAssignmentSnapshot;
  readonly version: number;
  readonly drainPool: SupportRoutingPoolKey | null;
}
