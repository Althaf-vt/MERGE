import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';

export const ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE = 'ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE';

export enum RoundRobinAssignmentOutcome {
  ASSIGNED = 'ASSIGNED',
  NO_CAPACITY = 'NO_CAPACITY',
  NOT_ROUTABLE = 'NOT_ROUTABLE',
  CONTENDED = 'CONTENDED',
}

export interface IAssignSupportTicketRoundRobinUseCase {
  execute(ticketId: string, poolKey: SupportRoutingPoolKey): Promise<RoundRobinAssignmentOutcome>;
}
