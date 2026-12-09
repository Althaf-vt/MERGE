import { ClassificationSource, SupportActivityType } from '../../domain/enums/support.enums';
import { SupportActivityMetadata } from '../../domain/interfaces/support-activity.types';
import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';

export const CLASSIFY_SUPPORT_TICKET_USE_CASE = 'CLASSIFY_SUPPORT_TICKET_USE_CASE';

export interface ClassificationTransitionRecord {
  activityType: SupportActivityType;
  summary: string;
  metadata: SupportActivityMetadata;
  source: ClassificationSource | null;
}

export interface IClassifySupportTicketUseCase {
  execute(ticketId: string): Promise<ClassifyTicketResult>;
}
