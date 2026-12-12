import { DomainEvent } from './domain-events.interface';

export const SUPPORT_ASSIGNMENT_COMMITTED = 'support.assignment.committed';

export interface SupportAssignmentCommittedEvent extends DomainEvent {
  readonly eventName: typeof SUPPORT_ASSIGNMENT_COMMITTED;
  readonly activityId: string;
  readonly ticketId: string;
  readonly actorId: string;
  readonly assigneeId: string;
  readonly previousAssigneeId: string | null;
  readonly capacityOverridden: boolean;
  readonly reason: string | null;
}
