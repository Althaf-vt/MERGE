import { Decisions, GoogleGenAI } from '@google/genai';
import { Injectable, Logger } from '@nestjs/common';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ITicketClassifierPort } from '../../application/interfaces/ticket-classifier-port.interface';
import {
  SUPPORT_CLASSIFICATION_POLICY,
  SUPPORT_DECISION_INSTRUCTIONS,
  SUPPORT_DECISION_QUESTION_KEYS,
  SUPPORT_TOPIC_DECISION_CRITERIA,
} from '../../domain/constants/support-classification.constant';
import { ClassificationSource, SupportTopic } from '../../domain/enums/support.enums';
import {
  TicketClassificationPrediction,
  TicketClassifierRequest,
} from '../../domain/interfaces/support-classification.types';

@Injectable()
export class GeminiDecisionTicketClassifierAdapter implements ITicketClassifierPort {
  private readonly _logger = new Logger(GeminiDecisionTicketClassifierAdapter.name);
  private readonly _client: GoogleGenAI | null;
  private readonly _modelName: string;
  private readonly _timeoutMs: number;

  constructor() {
    const apiKey = EnvConfig.gemini.apiKey?.trim();
    this._client = apiKey ? new GoogleGenAI({ apiKey }) : null;
    this._modelName = EnvConfig.gemini.supportDecisionModel;
    this._timeoutMs = EnvConfig.gemini.supportClassifierTimeoutMs;

    if (!this._client) {
      this._logger.warn('GEMINI_API_KEY is not configured; Gemini Decision 1 classifier is disabled.');
    }
  }

  async classify(request: TicketClassifierRequest): Promise<TicketClassificationPrediction | null> {
    if (!this._client) {
      return null;
    }

    const client = this._client;
    const model = this._modelName.startsWith('models/') ? this._modelName : `models/${this._modelName}`;
    const input = this._buildInput(request);

    try {
      const response = await this._retryOnTransient(() =>
        client.decisions.create(
          {
            model,
            input,
            questions: {
              [SUPPORT_DECISION_QUESTION_KEYS.TOPIC]: {
                type: 'choice',
                instructions: SUPPORT_DECISION_INSTRUCTIONS.TOPIC,
                criteria: { ...SUPPORT_TOPIC_DECISION_CRITERIA },
              },
              [SUPPORT_DECISION_QUESTION_KEYS.IS_SAFETY_RISK]: {
                type: 'noul',
                instructions: SUPPORT_DECISION_INSTRUCTIONS.IS_SAFETY_RISK.instructions,
                criteria: {
                  true_description: SUPPORT_DECISION_INSTRUCTIONS.IS_SAFETY_RISK.trueDescription,
                  false_description: SUPPORT_DECISION_INSTRUCTIONS.IS_SAFETY_RISK.falseDescription,
                },
              },
              [SUPPORT_DECISION_QUESTION_KEYS.IS_URGENT]: {
                type: 'noul',
                instructions: SUPPORT_DECISION_INSTRUCTIONS.IS_URGENT.instructions,
                criteria: {
                  true_description: SUPPORT_DECISION_INSTRUCTIONS.IS_URGENT.trueDescription,
                  false_description: SUPPORT_DECISION_INSTRUCTIONS.IS_URGENT.falseDescription,
                },
              },
              [SUPPORT_DECISION_QUESTION_KEYS.SEVERITY]: {
                type: 'score',
                instructions: SUPPORT_DECISION_INSTRUCTIONS.SEVERITY.instructions,
                criteria: [...SUPPORT_DECISION_INSTRUCTIONS.SEVERITY.criteria],
              },
            },
          },
          {
            timeout_ms: this._timeoutMs,
            fetch_options: { signal: AbortSignal.timeout(this._timeoutMs) },
          },
        ),
      );

      return this._parseResponse(response, request.ticketCode);
    } catch (error: unknown) {
      this._logger.warn(`Decision 1 classification failed for ${request.ticketCode}: ${getErrorMessage(error)}`);
      return null;
    }
  }

  private _buildInput(request: TicketClassifierRequest): string {
    const hint = request.hintCategory ?? 'NONE';
    return [
      `Channel: ${request.submissionChannel}`,
      `User Hint Category (non-authoritative): ${hint}`,
      `Subject: ${request.sanitizedSubject}`,
      `Description: ${request.sanitizedDescription}`,
    ].join('\n');
  }

  private _parseResponse(
    response: Decisions.CreateDecisionResponse,
    ticketCode: string,
  ): TicketClassificationPrediction | null {
    const answers = response.answers;
    if (!answers) {
      this._logger.warn(`Decision 1 returned empty answers for ${ticketCode}.`);
      return null;
    }

    const topicAnswer = answers[SUPPORT_DECISION_QUESTION_KEYS.TOPIC];
    const safetyAnswer = answers[SUPPORT_DECISION_QUESTION_KEYS.IS_SAFETY_RISK];
    const urgentAnswer = answers[SUPPORT_DECISION_QUESTION_KEYS.IS_URGENT];
    const severityAnswer = answers[SUPPORT_DECISION_QUESTION_KEYS.SEVERITY];

    if (topicAnswer?.type !== 'choice') {
      this._logger.warn(`Decision 1 omitted choice answer for ${ticketCode}.`);
      return null;
    }

    const topic = this._parseTopic(topicAnswer.choice);
    if (!topic) {
      this._logger.warn(`Decision 1 returned unrecognized topic "${topicAnswer.choice}" for ${ticketCode}.`);
      return null;
    }

    return {
      topic,
      confidence: this._clamp(topicAnswer.confidence, 0, 1),
      safetyScore: safetyAnswer?.type === 'noul' ? this._clamp(safetyAnswer.noul, 0, 1) : 0,
      urgentScore: urgentAnswer?.type === 'noul' ? this._clamp(urgentAnswer.noul, 0, 1) : 0,
      severityScore:
        severityAnswer?.type === 'score'
          ? this._clamp(
              severityAnswer.score,
              SUPPORT_CLASSIFICATION_POLICY.MIN_SEVERITY_SCORE,
              SUPPORT_CLASSIFICATION_POLICY.MAX_SEVERITY_SCORE,
            )
          : 0,
      source: ClassificationSource.PRIMARY_AI,
      model: this._modelName,
    };
  }

  private _parseTopic(raw: string): SupportTopic | null {
    for (const candidate of Object.values(SupportTopic)) {
      if (String(candidate) === raw) {
        return candidate;
      }
    }
    return null;
  }

  private _clamp(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
  }

  private async _retryOnTransient<T>(operation: () => Promise<T>): Promise<T> {
    let lastError: unknown;
    const maxAttempts = SUPPORT_CLASSIFICATION_POLICY.MAX_RETRY_ATTEMPTS;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error: unknown) {
        lastError = error;
        const message = getErrorMessage(error).toLowerCase();
        const isTransient =
          message.includes('429') ||
          message.includes('503') ||
          message.includes('rate') ||
          message.includes('timeout') ||
          message.includes('network');
        if (!isTransient || attempt === maxAttempts) {
          throw error;
        }
        const delayMs = SUPPORT_CLASSIFICATION_POLICY.RETRY_BASE_DELAY_MS * attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
    throw lastError;
  }
}
