import { GoogleGenAI, Schema, Type } from '@google/genai';
import { Injectable, Logger } from '@nestjs/common';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ILumenAiService } from '../../application/interfaces/lumen-ai-service.interface';
import { LumenInsightsGenerationInput, LumenInsightsResult } from '../../domain/interfaces/lumen-scrubber.types';
import { LumenPromptScrubber } from '../../domain/utils/lumen-prompt-scrubber.util';
import { LUMEN_AI_ADAPTER_CONFIG } from '../constants/lumen-ai.constants';
import { LumenAiResponseNormalizer } from './utils/lumen-ai-response-normalizer.util';

@Injectable()
export class GeminiLumenAiService implements ILumenAiService {
  private readonly _logger = new Logger(GeminiLumenAiService.name);
  private readonly _client: GoogleGenAI | null;
  private readonly _modelName: string;
  private readonly _timeoutMs: number;
  private readonly _temperature: number;
  private readonly _responseSchema: Schema;

  constructor() {
    const apiKey = EnvConfig.gemini.apiKey?.trim();
    this._client = apiKey ? new GoogleGenAI({ apiKey }) : null;
    this._modelName = EnvConfig.gemini.lumenModel;
    this._timeoutMs = Math.max(EnvConfig.gemini.lumenTimeoutMs, LUMEN_AI_ADAPTER_CONFIG.MIN_DEADLINE_MS);
    this._temperature = EnvConfig.gemini.lumenTemperature;
    this._responseSchema = {
      type: Type.OBJECT,
      required: [...LUMEN_AI_ADAPTER_CONFIG.REQUIRED_RESPONSE_FIELDS],
      properties: {
        assessment: { type: Type.STRING },
        compatibilityHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
        selectionReasons: { type: Type.ARRAY, items: { type: Type.STRING } },
        alignmentAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
        draftMessage: { type: Type.STRING, nullable: true },
      },
    };

    if (!this._client) {
      this._logger.warn(LUMEN_AI_ADAPTER_CONFIG.DISABLED_API_KEY_WARNING);
    }
  }

  async generateInsights(input: LumenInsightsGenerationInput): Promise<LumenInsightsResult> {
    if (!this._client) {
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }

    const promptPayload = JSON.stringify({
      viewer: input.viewer,
      candidate: input.candidate,
      matchScore: input.matchScore,
      deterministicHighlights: input.deterministicHighlights,
      draftGenerationEnabled: input.draftGenerationEnabled,
    });

    try {
      const response = await this._client.models.generateContent({
        model: this._modelName,
        contents: promptPayload,
        config: {
          systemInstruction: LUMEN_AI_ADAPTER_CONFIG.SYSTEM_INSTRUCTION,
          temperature: this._temperature,
          responseMimeType: LUMEN_AI_ADAPTER_CONFIG.RESPONSE_MIME_TYPE,
          responseSchema: this._responseSchema,
          abortSignal: AbortSignal.timeout(this._timeoutMs),
          httpOptions: { timeout: this._timeoutMs },
        },
      });

      return LumenAiResponseNormalizer.normalize(response.text, input, this._modelName);
    } catch (error: unknown) {
      this._logger.warn(LUMEN_AI_ADAPTER_CONFIG.GENERATION_FAILED_WARNING(getErrorMessage(error)));
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }
  }
}
