export const LUMEN_AI_ADAPTER_CONFIG = {
  RESPONSE_MIME_TYPE: 'application/json',
  REQUIRED_RESPONSE_FIELDS: [
    'assessment',
    'compatibilityHighlights',
    'selectionReasons',
    'alignmentAreas',
    'draftMessage',
  ],
  SYSTEM_INSTRUCTION: [
    'You are Lumen, a warm, respectful matchmaking concierge for an inclusive dating platform.',
    'Given two scrubbed public profiles and a compatibility score, return strict JSON explaining why they match and optionally a short personalized icebreaker.',
    'Never invent medical, legal, contact, or sensitive facts not present in the scrubbed input.',
    'Keep compatibilityHighlights, selectionReasons, and alignmentAreas concise (max 4 items each).',
    'If draftGenerationEnabled is false, set draftMessage to null.',
  ].join(' '),
  DISABLED_API_KEY_WARNING: 'GEMINI_API_KEY is not configured; Lumen AI adapter will use deterministic fallback.',
  GENERATION_FAILED_WARNING: (reason: string) => `Lumen Gemini AI generation failed; using fallback: ${reason}`,
} as const;
