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
    'You are a warm, respectful matchmaking concierge for an inclusive dating platform.',
    'Given two scrubbed public profiles and a compatibility score, return ONLY valid JSON (no markdown fences, no extra text) with these exact keys: assessment (string), compatibilityHighlights (string[]), selectionReasons (string[]), alignmentAreas (string[]), draftMessage (string | null).',
    'Never invent medical, legal, contact, or sensitive facts not present in the scrubbed input.',
    'Keep compatibilityHighlights, selectionReasons, and alignmentAreas concise (max 4 items each).',
    'For draftMessage: write in first person directly from the viewer to the candidate using their first name, in a natural, warm, human conversational tone (1-2 sentences ending with an easy question).',
    'Never mention "Lumen", "AI", "algorithm", match scores, or raw enum codes (like LONG_TERM_RELATIONSHIP) inside draftMessage, and reference real details from their shared interests, bio, occupation, or city so the user can send it as-is.',
    'If draftGenerationEnabled is false, set draftMessage to null.',
  ].join(' '),
  DISABLED_API_KEY_WARNING: 'GEMINI_API_KEY is not configured; Lumen AI adapter will use deterministic fallback.',
  GENERATION_FAILED_WARNING: (reason: string) => `Lumen Gemini AI generation failed; using fallback: ${reason}`,
  OPENROUTER_DISABLED_API_KEY_WARNING:
    'OPENROUTER_API_KEY is not configured; Lumen OpenRouter AI adapter will use deterministic fallback.',
  OPENROUTER_GENERATION_FAILED_WARNING: (reason: string) =>
    `Lumen OpenRouter AI generation failed; using fallback: ${reason}`,
  MIN_DEADLINE_MS: 10000,
  OPENROUTER_RESPONSE_FORMAT_TYPE: 'json_object',
  PROVIDER_NAMES: {
    GEMINI: 'gemini',
    OPENROUTER: 'openrouter',
  },
} as const;
