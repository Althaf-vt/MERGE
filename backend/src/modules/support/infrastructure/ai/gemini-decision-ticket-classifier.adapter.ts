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
import { ClassificationSource } from '../../domain/enums/support.enums';
import {
  TicketClassificationPrediction,
  TicketClassifierRequest,
} from '../../domain/interfaces/support-classification.types';
import {
  buildTicketClassifierInput,
  clampClassifierScore,
  parseSupportTopic,
  retryOnTransientAiError,
} from './support-classifier-adapter.helper';

@Injectable()
export class GeminiDecisionTicketClassifierAdapter implements ITicketClassifierPort {
  private readonly _logger = new Logger(GeminiDecisionTicketClassifierAdapter.name);
  private readonly _client: GoogleGenAI | null;
  private readonly _modelName: string;
  private readonly _timeoutMs: number;

  constructor() {
    const apiKey = EnvConfig.gemini.apiKey?.trim();
    this._client = apiKey ? new GoogleGenAI({ apiKey, apiVersion: 'v1beta' }) : null;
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
    const input = buildTicketClassifierInput(request);

    try {
      const response = await retryOnTransientAiError(() =>
        client.decisions.create(
          {
            api_version: 'v1beta',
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

    const topic = parseSupportTopic(topicAnswer.choice);
    if (!topic) {
      this._logger.warn(`Decision 1 returned unrecognized topic "${topicAnswer.choice}" for ${ticketCode}.`);
      return null;
    }

    return {
      topic,
      confidence: clampClassifierScore(topicAnswer.confidence, 0, 1),
      safetyScore: safetyAnswer?.type === 'noul' ? clampClassifierScore(safetyAnswer.noul, 0, 1) : 0,
      urgentScore: urgentAnswer?.type === 'noul' ? clampClassifierScore(urgentAnswer.noul, 0, 1) : 0,
      severityScore:
        severityAnswer?.type === 'score'
          ? clampClassifierScore(
              severityAnswer.score,
              SUPPORT_CLASSIFICATION_POLICY.MIN_SEVERITY_SCORE,
              SUPPORT_CLASSIFICATION_POLICY.MAX_SEVERITY_SCORE,
            )
          : 0,
      source: ClassificationSource.PRIMARY_AI,
      model: this._modelName,
    };
  }
}
