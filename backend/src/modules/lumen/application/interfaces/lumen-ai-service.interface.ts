import { LumenInsightsGenerationInput, LumenInsightsResult } from '../../domain/interfaces/lumen-scrubber.types';

export const LUMEN_AI_SERVICE = 'LUMEN_AI_SERVICE';

export interface ILumenAiService {
  generateInsights(input: LumenInsightsGenerationInput): Promise<LumenInsightsResult>;
}
