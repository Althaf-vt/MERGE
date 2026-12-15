import { GoogleGenAI, Schema, Type } from '@google/genai';
import { Injectable, Logger } from '@nestjs/common';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { ILumenAiService } from '../../application/interfaces/lumen-ai-service.interface';
import { LUMEN_POLICY, LUMEN_SCRUBBER_CONSTANTS } from '../../domain/constants/lumen.constants';
import { LumenInsightsGenerationInput, LumenInsightsResult } from '../../domain/interfaces/lumen-scrubber.types';
import { LumenPromptScrubber } from '../../domain/utils/lumen-prompt-scrubber.util';
import { LUMEN_AI_ADAPTER_CONFIG } from '../constants/lumen-ai.constants';

interface ParsedLumenGeminiJson {
  assessment?: string;
  compatibilityHighlights?: string[];
  selectionReasons?: string[];
  alignmentAreas?: string[];
  draftMessage?: string | null;
}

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
    this._modelName = EnvConfig.gemini.model;
    this._timeoutMs = EnvConfig.gemini.supportClassifierTimeoutMs;
    this._temperature = EnvConfig.gemini.coachTemperature;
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

      const rawText = response.text?.trim();
      if (!rawText) {
        return LumenPromptScrubber.buildDeterministicFallback(input);
      }

      const parsedRaw: unknown = JSON.parse(rawText);
      if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
        return LumenPromptScrubber.buildDeterministicFallback(input);
      }

      const parsed = parsedRaw as ParsedLumenGeminiJson;
      const assessment = typeof parsed.assessment === 'string' ? parsed.assessment.trim() : '';
      if (!assessment) {
        return LumenPromptScrubber.buildDeterministicFallback(input);
      }

      const normalizeList = (items: unknown, fallback: string[]): string[] => {
        if (!Array.isArray(items)) return fallback;
        const cleaned = items
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
          .slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_LIST_ITEMS_IN_INSIGHTS);
        return cleaned.length > 0 ? cleaned : fallback;
      };

      const fallback = LumenPromptScrubber.buildDeterministicFallback(input);
      const parsedDraft = typeof parsed.draftMessage === 'string' ? parsed.draftMessage.trim() : '';
      const draftMessage = input.draftGenerationEnabled ? parsedDraft || fallback.draftMessage : null;

      return {
        assessment,
        compatibilityHighlights: normalizeList(parsed.compatibilityHighlights, fallback.compatibilityHighlights).slice(
          0,
          LUMEN_POLICY.MAX_HIGHLIGHTS,
        ),
        selectionReasons: normalizeList(parsed.selectionReasons, fallback.selectionReasons),
        alignmentAreas: normalizeList(parsed.alignmentAreas, fallback.alignmentAreas),
        draftMessage,
        aiFallbackUsed: false,
        modelUsed: this._modelName,
      };
    } catch (error: unknown) {
      this._logger.warn(LUMEN_AI_ADAPTER_CONFIG.GENERATION_FAILED_WARNING(getErrorMessage(error)));
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }
  }
}
