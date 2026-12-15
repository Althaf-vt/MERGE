import { LUMEN_POLICY, LUMEN_SCRUBBER_CONSTANTS } from '../constants/lumen.constants';
import {
  LumenInsightsGenerationInput,
  LumenInsightsResult,
  LumenProfileScrubInput,
  LumenScrubbedProfile,
} from '../interfaces/lumen-scrubber.types';

export class LumenPromptScrubber {
  public static scrubProfile(input: LumenProfileScrubInput): LumenScrubbedProfile {
    const trimmedBio = input.bio?.trim() ?? null;
    const safeBio = trimmedBio ? trimmedBio.slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_BIO_LENGTH) : null;

    return {
      displayName: input.displayName?.trim() || LUMEN_SCRUBBER_CONSTANTS.DEFAULT_FALLBACK_DISPLAY_NAME,
      age: typeof input.age === 'number' && Number.isFinite(input.age) ? input.age : null,
      city: input.city?.trim() || null,
      country: input.country?.trim() || null,
      bio: safeBio,
      occupation: input.occupation?.trim() || null,
      interests: (input.interests ?? [])
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_INTERESTS_IN_PROMPT),
      selectedTraits: (input.selectedTraits ?? [])
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_TRAITS_IN_PROMPT),
      relationshipGoal: input.relationshipGoal?.trim() || null,
    };
  }

  public static computeDeterministicHighlights(
    viewer: LumenScrubbedProfile,
    candidate: LumenScrubbedProfile,
  ): string[] {
    const highlights: string[] = [];

    const viewerInterests = new Set(viewer.interests.map((item) => item.toLowerCase()));
    const sharedInterests = candidate.interests.filter((item) => viewerInterests.has(item.toLowerCase()));
    if (sharedInterests.length > 0) {
      highlights.push(
        LUMEN_SCRUBBER_CONSTANTS.FORMAT_SHARED_INTERESTS(
          sharedInterests.slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_SHARED_ITEMS_IN_HIGHLIGHT).join(', '),
        ),
      );
    }

    const viewerTraits = new Set(viewer.selectedTraits.map((item) => item.toLowerCase()));
    const sharedTraits = candidate.selectedTraits.filter((item) => viewerTraits.has(item.toLowerCase()));
    if (sharedTraits.length > 0) {
      highlights.push(
        LUMEN_SCRUBBER_CONSTANTS.FORMAT_SHARED_TRAITS(
          sharedTraits.slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_SHARED_ITEMS_IN_HIGHLIGHT).join(', '),
        ),
      );
    }

    if (
      viewer.relationshipGoal &&
      candidate.relationshipGoal &&
      viewer.relationshipGoal === candidate.relationshipGoal
    ) {
      highlights.push(LUMEN_SCRUBBER_CONSTANTS.FORMAT_RELATIONSHIP_GOAL(candidate.relationshipGoal));
    }

    if (viewer.city && candidate.city && viewer.city.toLowerCase() === candidate.city.toLowerCase()) {
      highlights.push(LUMEN_SCRUBBER_CONSTANTS.FORMAT_SAME_CITY(candidate.city));
    }

    if (highlights.length === 0) {
      highlights.push(LUMEN_SCRUBBER_CONSTANTS.FALLBACK_HIGHLIGHT_DEFAULT);
    }

    return highlights.slice(0, LUMEN_POLICY.MAX_HIGHLIGHTS);
  }

  public static buildDeterministicFallback(input: LumenInsightsGenerationInput): LumenInsightsResult {
    const cleanedProvidedHighlights = (input.deterministicHighlights ?? [])
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .slice(0, LUMEN_POLICY.MAX_HIGHLIGHTS);

    const highlights =
      cleanedProvidedHighlights.length > 0
        ? cleanedProvidedHighlights
        : LumenPromptScrubber.computeDeterministicHighlights(input.viewer, input.candidate);

    const candidateName = input.candidate.displayName?.trim() || LUMEN_SCRUBBER_CONSTANTS.DEFAULT_FALLBACK_DISPLAY_NAME;
    const assessment = LUMEN_SCRUBBER_CONSTANTS.FORMAT_FALLBACK_ASSESSMENT(
      candidateName,
      input.matchScore,
      highlights[0],
    );

    const draftMessage = input.draftGenerationEnabled
      ? LumenPromptScrubber.buildFallbackDraftMessage(candidateName, input.viewer, input.candidate)
      : null;

    return {
      assessment,
      compatibilityHighlights: highlights,
      selectionReasons: [LUMEN_SCRUBBER_CONSTANTS.FALLBACK_REASON_VECTOR],
      alignmentAreas: [LUMEN_SCRUBBER_CONSTANTS.FALLBACK_ALIGNMENT_GENERAL],
      draftMessage,
      aiFallbackUsed: true,
      modelUsed: LUMEN_POLICY.FALLBACK_MODEL_LABEL,
    };
  }

  private static buildFallbackDraftMessage(
    candidateName: string,
    viewer: LumenScrubbedProfile,
    candidate: LumenScrubbedProfile,
  ): string {
    const sharedInterests = viewer.interests.filter((item) =>
      candidate.interests.some((c) => c.toLowerCase() === item.toLowerCase()),
    );
    if (sharedInterests.length > 0) {
      const topic = sharedInterests
        .slice(0, LUMEN_SCRUBBER_CONSTANTS.MAX_SHARED_ITEMS_IN_HIGHLIGHT)
        .map((s) => s.toLowerCase())
        .join(' and ');
      return `Hey ${candidateName}! I noticed we're both into ${topic} — what's been keeping you inspired lately?`;
    }

    const sameCity =
      viewer.city && candidate.city && viewer.city.toLowerCase() === candidate.city.toLowerCase()
        ? candidate.city
        : null;
    if (sameCity && candidate.occupation) {
      return `Hey ${candidateName}! Fellow ${sameCity} local here — how's ${candidate.occupation.toLowerCase()} treating you lately? Would love to connect.`;
    }

    const sharedTraits = viewer.selectedTraits.filter((item) =>
      candidate.selectedTraits.some((c) => c.toLowerCase() === item.toLowerCase()),
    );
    if (sharedTraits.length > 0) {
      return `Hey ${candidateName}! Loved your vibe on your profile — always great meeting someone equally ${sharedTraits[0].toLowerCase()}. How's your week going?`;
    }

    if (candidate.occupation) {
      return `Hey ${candidateName}! Really enjoyed reading your profile — ${candidate.occupation.toLowerCase()} sounds fascinating. What do you enjoy doing outside of work?`;
    }

    if (sameCity) {
      return `Hey ${candidateName}! Great to see someone else from ${sameCity} on here — what's your favorite spot around town?`;
    }

    return LUMEN_SCRUBBER_CONSTANTS.FORMAT_FALLBACK_DRAFT(candidateName, '');
  }
}
