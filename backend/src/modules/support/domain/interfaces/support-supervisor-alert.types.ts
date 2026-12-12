import { SupportSupervisorAlertCondition } from '../enums/support-supervisor-alert.enum';

export interface SupportSupervisorAlertOccurrence {
  readonly condition: SupportSupervisorAlertCondition;
  readonly episodeKey: string;
}

export interface SupportSupervisorAlertOccurrenceKey extends SupportSupervisorAlertOccurrence {
  readonly ticketId: string;
}

export interface SupportSupervisorAlertOccurrenceRecord extends SupportSupervisorAlertOccurrenceKey {
  readonly id: string;
  readonly recordedAt: Date;
}

export interface SupportSupervisorAlertOccurrencePage {
  readonly occurrences: SupportSupervisorAlertOccurrenceRecord[];
  readonly nextCursor: string | null;
}

export interface SupportSupervisorAlertDeliveryKey extends SupportSupervisorAlertOccurrence {
  readonly ticketId: string;
  readonly recipientAdminId: string;
}

export interface SupportSupervisorAlertPendingDelivery extends SupportSupervisorAlertDeliveryKey {
  readonly id: string;
}

export interface SupportSupervisorAlertPendingQuery {
  readonly now: Date;
  readonly limit: number;
  readonly afterDeliveryId?: string;
  readonly ticketId?: string;
}

export interface SupportSupervisorAlertPendingPage {
  readonly deliveries: SupportSupervisorAlertPendingDelivery[];
  readonly nextCursor: string | null;
}
