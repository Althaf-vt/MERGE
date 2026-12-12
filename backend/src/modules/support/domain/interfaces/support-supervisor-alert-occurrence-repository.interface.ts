import {
  SupportSupervisorAlertOccurrenceKey,
  SupportSupervisorAlertOccurrencePage,
  SupportSupervisorAlertOccurrenceRecord,
} from './support-supervisor-alert.types';
import { SupportTransactionSession } from './support-transaction.interface';

export const SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY = 'SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY';

export interface ISupportSupervisorAlertOccurrenceRepository {
  recordOccurrence(
    key: SupportSupervisorAlertOccurrenceKey,
    recordedAt: Date,
    session?: SupportTransactionSession,
  ): Promise<void>;
  findByTicketId(ticketId: string): Promise<SupportSupervisorAlertOccurrenceRecord[]>;
  findOccurrencesPage(limit: number, afterOccurrenceId?: string): Promise<SupportSupervisorAlertOccurrencePage>;
}
