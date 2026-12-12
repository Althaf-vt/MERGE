import { ClassificationStatus, TicketAssignmentStatus, TicketPriority, TicketStatus } from '../enums/support.enums';

export interface SupportRoundRobinCandidate {
  readonly ticketStatus: TicketStatus;
  readonly assignmentStatus: TicketAssignmentStatus;
  readonly classificationStatus: ClassificationStatus;
  readonly priority: TicketPriority;
}

export interface SupportRoundRobinEligibilityCriteria {
  readonly ticketStatuses: readonly TicketStatus[];
  readonly assignmentStatus: TicketAssignmentStatus;
  readonly classificationStatuses: readonly ClassificationStatus[];
  readonly excludedPriority?: TicketPriority;
  readonly triageException?: {
    readonly priority: TicketPriority;
    readonly classificationStatus: ClassificationStatus;
  };
}
