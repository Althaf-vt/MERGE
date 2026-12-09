import {
  SupportClassificationThresholds,
  TicketClassificationPrediction,
  TicketClassifierRequest,
} from '../../domain/interfaces/support-classification.types';

export const TICKET_CLASSIFIER_PORT = 'TICKET_CLASSIFIER_PORT';
export const PRIMARY_TICKET_CLASSIFIER = 'PRIMARY_TICKET_CLASSIFIER';
export const FALLBACK_TICKET_CLASSIFIER = 'FALLBACK_TICKET_CLASSIFIER';
export const SUPPORT_CLASSIFIER_CONFIG = 'SUPPORT_CLASSIFIER_CONFIG';

export type ISupportClassifierConfig = SupportClassificationThresholds;

export interface ITicketClassifierPort {
  classify(request: TicketClassifierRequest): Promise<TicketClassificationPrediction | null>;
}
