import { Inject, Injectable, Logger } from '@nestjs/common';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import {
  FALLBACK_TICKET_CLASSIFIER,
  ITicketClassifierPort,
  PRIMARY_TICKET_CLASSIFIER,
} from '../../application/interfaces/ticket-classifier-port.interface';
import {
  TicketClassificationPrediction,
  TicketClassifierRequest,
} from '../../domain/interfaces/support-classification.types';

@Injectable()
export class ResilientTicketClassifierAdapter implements ITicketClassifierPort {
  private readonly _logger = new Logger(ResilientTicketClassifierAdapter.name);

  constructor(
    @Inject(PRIMARY_TICKET_CLASSIFIER) private readonly _primaryClassifier: ITicketClassifierPort,
    @Inject(FALLBACK_TICKET_CLASSIFIER) private readonly _fallbackClassifier: ITicketClassifierPort,
  ) {}

  async classify(request: TicketClassifierRequest): Promise<TicketClassificationPrediction | null> {
    const confidenceThreshold = EnvConfig.gemini.supportClassifierConfidenceThreshold;
    const safetyThreshold = EnvConfig.gemini.supportClassifierSafetyThreshold;

    const primary = await this._runSafely(this._primaryClassifier, request, 'primary');
    if (primary && (primary.confidence >= confidenceThreshold || primary.safetyScore >= safetyThreshold)) {
      return primary;
    }

    this._logger.warn(
      `Primary classifier unavailable or low-confidence for ${request.ticketCode}; invoking fallback classifier.`,
    );

    const fallback = await this._runSafely(this._fallbackClassifier, request, 'fallback');
    if (!fallback) {
      return primary;
    }
    if (!primary) {
      return fallback;
    }
    if (fallback.confidence >= confidenceThreshold || fallback.safetyScore >= safetyThreshold) {
      return fallback;
    }

    return fallback.confidence > primary.confidence ? fallback : primary;
  }

  private async _runSafely(
    adapter: ITicketClassifierPort,
    request: TicketClassifierRequest,
    label: string,
  ): Promise<TicketClassificationPrediction | null> {
    try {
      return await adapter.classify(request);
    } catch (error: unknown) {
      this._logger.warn(`Support ${label} classifier threw for ${request.ticketCode}: ${getErrorMessage(error)}`);
      return null;
    }
  }
}
