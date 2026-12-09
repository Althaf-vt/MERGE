import { GoogleGenAI, Schema, Type } from '@google/genai';
import { Injectable, Logger } from '@nestjs/common';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ITicketClassifierPort } from '../../application/interfaces/ticket-classifier-port.interface';
import {
  SUPPORT_CLASSIFICATION_POLICY,
  SUPPORT_JSON_FALLBACK_INSTRUCTIONS,
  SUPPORT_JSON_FALLBACK_REQUIRED_FIELDS,
  SUPPORT_TOPIC_DECISION_CRITERIA,
} from '../../domain/constants/support-classification.constant';
import { ClassificationSource, SupportTopic } from '../../domain/enums/support.enums';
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
export class GeminiStructuredJsonFallbackClassifierAdapter implements ITicketClassifierPort {
  private readonly _logger = new Logger(GeminiStructuredJsonFallbackClassifierAdapter.name);
  private readonly _client: GoogleGenAI | null;
  private readonly _modelName: string;
  private readonly _timeoutMs: number;
  private readonly _responseSchema: Schema;

  constructor() {
    const apiKey = EnvConfig.gemini.apiKey?.trim();
    this._client = apiKey ? new GoogleGenAI({ apiKey }) : null;
    this._modelName = EnvConfig.gemini.supportFallbackModel;
    this._timeoutMs = EnvConfig.gemini.supportClassifierTimeoutMs;
    this._responseSchema = {
      type: Type.OBJECT,
      required: SUPPORT_JSON_FALLBACK_REQUIRED_FIELDS,
      properties: {
        topic: { type: Type.STRING, format: 'enum', enum: Object.values(SupportTopic) },
        confidence: { type: Type.NUMBER },
        safetyScore: { type: Type.NUMBER },
        urgentScore: { type: Type.NUMBER },
        severityScore: { type: Type.NUMBER },
      },
    };

    if (!this._client) {
      this._logger.warn('GEMINI_API_KEY is not configured; Gemini JSON fallback classifier is disabled.');
    }
  }

  async classify(request: TicketClassifierRequest): Promise<TicketClassificationPrediction | null> {
    if (!this._client) {
      return null;
    }

    const client = this._client;
    const contents = buildTicketClassifierInput(request);
    const topicGuide = Object.entries(SUPPORT_TOPIC_DECISION_CRITERIA)
      .map(([topic, desc]) => `- ${topic}: ${desc}`)
      .join('\n');

    try {
      const response = await retryOnTransientAiError(() =>
        client.models.generateContent({
          model: this._modelName,
          contents,
          config: {
            systemInstruction: `${SUPPORT_JSON_FALLBACK_INSTRUCTIONS}\n\nAllowed topics:\n${topicGuide}`,
            temperature: SUPPORT_CLASSIFICATION_POLICY.JSON_FALLBACK_TEMPERATURE,
            responseMimeType: 'application/json',
            responseSchema: this._responseSchema,
            abortSignal: AbortSignal.timeout(this._timeoutMs),
            httpOptions: { timeout: this._timeoutMs },
          },
        }),
      );

      return this._parseJsonResponse(response.text, request.ticketCode);
    } catch (error: unknown) {
      this._logger.warn(`Structured JSON fallback failed for ${request.ticketCode}: ${getErrorMessage(error)}`);
      return null;
    }
  }

  private _parseJsonResponse(rawText: string | undefined, ticketCode: string): TicketClassificationPrediction | null {
    if (!rawText || !rawText.trim()) {
      this._logger.warn(`Structured JSON fallback returned empty response for ${ticketCode}.`);
      return null;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      this._logger.warn(`Structured JSON fallback returned invalid JSON for ${ticketCode}.`);
      return null;
    }

    if (!this._isRecord(parsed) || typeof parsed.topic !== 'string' || typeof parsed.confidence !== 'number') {
      this._logger.warn(`Structured JSON fallback missed required fields for ${ticketCode}.`);
      return null;
    }

    const topic = parseSupportTopic(parsed.topic);
    if (!topic) {
      this._logger.warn(`Structured JSON fallback returned unrecognized topic "${parsed.topic}" for ${ticketCode}.`);
      return null;
    }

    const safetyScore = typeof parsed.safetyScore === 'number' ? parsed.safetyScore : 0;
    const urgentScore = typeof parsed.urgentScore === 'number' ? parsed.urgentScore : 0;
    const severityScore = typeof parsed.severityScore === 'number' ? parsed.severityScore : 0;

    return {
      topic,
      confidence: clampClassifierScore(parsed.confidence, 0, 1),
      safetyScore: clampClassifierScore(safetyScore, 0, 1),
      urgentScore: clampClassifierScore(urgentScore, 0, 1),
      severityScore: clampClassifierScore(
        severityScore,
        SUPPORT_CLASSIFICATION_POLICY.MIN_SEVERITY_SCORE,
        SUPPORT_CLASSIFICATION_POLICY.MAX_SEVERITY_SCORE,
      ),
      source: ClassificationSource.FALLBACK_AI,
      model: this._modelName,
    };
  }

  private _isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
