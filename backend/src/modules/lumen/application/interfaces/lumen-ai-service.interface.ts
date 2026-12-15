import { LumenScrubbedProfile } from '../../domain/interfaces/lumen-scrubber.types';

export const LUMEN_AI_SERVICE = 'LUMEN_AI_SERVICE';

export interface GenerateLumenInsightsInput {
  viewer: LumenScrubbedProfile;
  candidate: LumenScrubbedProfile;
  matchScore: number;
  deterministicHighlights: string[];
  draftGenerationEnabled: boolean;
}

export interface LumenAiInsightsResult {
  assessment: string;
  compatibilityHighlights: string[];
  selectionReasons: string[];
  alignmentAreas: string[];
  draftMessage: string | null;
  aiFallbackUsed: boolean;
  modelUsed: string;
}

export interface ILumenAiService {
  generateInsights(input: GenerateLumenInsightsInput): Promise<LumenAiInsightsResult>;
}
