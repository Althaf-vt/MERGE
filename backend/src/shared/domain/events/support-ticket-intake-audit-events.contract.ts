import { DomainEvent } from './domain-events.interface';

export const SUPPORT_TICKET_INTAKE_COMMITTED = 'support.ticket.intake.committed';

export interface SupportTicketIntakeCommittedEvent extends DomainEvent {
  readonly eventName: typeof SUPPORT_TICKET_INTAKE_COMMITTED;
  readonly activityId: string;
  readonly ticketId: string;
  readonly submissionChannel: string;
}
