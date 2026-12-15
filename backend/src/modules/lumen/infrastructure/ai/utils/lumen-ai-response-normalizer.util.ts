import { LUMEN_POLICY, LUMEN_SCRUBBER_CONSTANTS } from '../../../domain/constants/lumen.constants';
import { LumenInsightsGenerationInput, LumenInsightsResult } from '../../../domain/interfaces/lumen-scrubber.types';
import { LumenPromptScrubber } from '../../../domain/utils/lumen-prompt-scrubber.util';
import { ParsedLumenAiJson } from '../interfaces/lumen-ai-adapter.types';

export class LumenAiResponseNormalizer {
  private static normalizeList(items: unknown, fallback: string[]): string[] {
    if (!Array.isArray(items)) {
      return fallback;
    }

    const cleaned = items
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_LIST_ITEMS_IN_INSIGHTS);

    return cleaned.length > 0 ? cleaned : fallback;
  }

  public static normalize(
    rawText: string | undefined,
    input: LumenInsightsGenerationInput,
    modelUsed: string,
  ): LumenInsightsResult {
    const cleaned = rawText
      ?.replace(/```(?:json)?/gi, '')
      .replace(/```/g, '')
      .trim();
    if (!cleaned) {
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    const jsonPayload = jsonMatch ? jsonMatch[0] : cleaned;

    let parsedRaw: unknown;
    try {
      parsedRaw = JSON.parse(jsonPayload);
    } catch {
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }

    if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }

    const parsed = parsedRaw as ParsedLumenAiJson;
    const assessment = typeof parsed.assessment === 'string' ? parsed.assessment.trim() : '';
    if (!assessment) {
      return LumenPromptScrubber.buildDeterministicFallback(input);
    }

    const fallback = LumenPromptScrubber.buildDeterministicFallback(input);
    const parsedDraft = typeof parsed.draftMessage === 'string' ? parsed.draftMessage.trim() : '';
    const draftMessage = input.draftGenerationEnabled ? parsedDraft || fallback.draftMessage : null;

    return {
      assessment,
      compatibilityHighlights: LumenAiResponseNormalizer.normalizeList(
        parsed.compatibilityHighlights,
        fallback.compatibilityHighlights,
      ).slice(0, LUMEN_POLICY.MAX_HIGHLIGHTS),
      selectionReasons: LumenAiResponseNormalizer.normalizeList(parsed.selectionReasons, fallback.selectionReasons),
      alignmentAreas: LumenAiResponseNormalizer.normalizeList(parsed.alignmentAreas, fallback.alignmentAreas),
      draftMessage,
      aiFallbackUsed: false,
      modelUsed,
    };
  }
}
