import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { AI_MESSAGE_ROLE, OPENROUTER_HEADERS } from '../../../../shared/infrastructure/constants/ai-protocol.constant';
import { ILumenAiService } from '../../application/interfaces/lumen-ai-service.interface';
import { LumenInsightsGenerationInput, LumenInsightsResult } from '../../domain/interfaces/lumen-scrubber.types';
import { LumenPromptScrubber } from '../../domain/utils/lumen-prompt-scrubber.util';
import { LUMEN_AI_ADAPTER_CONFIG } from '../constants/lumen-ai.constants';
import { LumenAiResponseNormalizer } from './utils/lumen-ai-response-normalizer.util';

@Injectable()
export class OpenRouterLumenAiService implements ILumenAiService {
  private readonly _logger = new Logger(OpenRouterLumenAiService.name);
  private readonly _client: OpenAI | null;
  private readonly _modelName: string;
  private readonly _timeoutMs: number;
  private readonly _temperature: number;

  constructor() {
    const apiKey = EnvConfig.ai.apiKey?.trim();
    this._modelName = EnvConfig.ai.lumenModel;
    this._timeoutMs = EnvConfig.ai.lumenTimeoutMs;
    this._temperature = EnvConfig.ai.lumenTemperature;

    this._client = apiKey
      ? new OpenAI({
          baseURL: EnvConfig.ai.baseUrl,
          apiKey,
          timeout: this._timeoutMs,
          defaultHeaders: {
            [OPENROUTER_HEADERS.REFERER]: EnvConfig.app.frontendUrl,
            [OPENROUTER_HEADERS.TITLE]: EnvConfig.app.name,
          },
        })
      : null;

    if (!this._client) {
      this._logger.warn(LUMEN_AI_ADAPTER_CONFIG.OPENROUTER_DISABLED_API_KEY_WARNING);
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
      const response = await this._client.chat.completions.create({
        model: this._modelName,
        temperature: this._temperature,
        messages: [
          { role: AI_MESSAGE_ROLE.SYSTEM, content: LUMEN_AI_ADAPTER_CONFIG.SYSTEM_INSTRUCTION },
          { role: AI_MESSAGE_ROLE.USER, content: promptPayload },
        ],
      });

      const rawText = response.choices[0]?.message?.content ?? undefined;
      const result = LumenAiResponseNormalizer.normalize(rawText, input, this._modelName);
      if (result.aiFallbackUsed) {
        this._logger.warn(
          LUMEN_AI_ADAPTER_CONFIG.OPENROUTER_GENERATION_FAILED_WARNING('Invalid or empty JSON payload from model.'),
        );
      }
      return result;
    } catch (error: unknown) {
      this._logger.warn(LUMEN_AI_ADAPTER_CONFIG.OPENROUTER_GENERATION_FAILED_WARNING(getErrorMessage(error)));
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }
  }
}
