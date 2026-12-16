import { ScenarioTimeframe } from '../../../../shared/domain/enums/scene-partner.enums';

export const SCENE_PARTNER_POLICY = {
  DEFAULT_MAX_DURATION_MINUTES: 20,
  DEFAULT_CUSTOM_SCENARIO_TITLE: 'Custom Scenario',
  CUSTOM_SCENARIO_ID_PREFIX: 'scenario-custom-',
  DEFAULT_USER_DISPLAY_NAME: 'User',
  MIN_MESSAGE_LENGTH: 1,
  MAX_MESSAGE_LENGTH: 1000,
  MIN_SCENARIO_TITLE_LENGTH: 3,
  MAX_SCENARIO_TITLE_LENGTH: 100,
  MIN_SCENARIO_PROMPT_LENGTH: 5,
  MAX_SCENARIO_PROMPT_LENGTH: 500,
} as const;

export const SCENE_PARTNER_ANALYTICS_POLICY = {
  DEFAULT_TIMEFRAME: ScenarioTimeframe.THIRTY_DAYS,
  RECENT_SESSIONS_LIMIT: 5,
  TIMEFRAME_DAYS_MAP: {
    [ScenarioTimeframe.SEVEN_DAYS]: 7,
    [ScenarioTimeframe.THIRTY_DAYS]: 30,
    [ScenarioTimeframe.NINETY_DAYS]: 90,
  },
} as const;

export const SCENE_PARTNER_SAFETY = {
  // Prohibited severe profanity, hate speech, and explicit sexual solicitations (Layer 1 safety)
  PROHIBITED_CONTENT_REGEX:
    /\b(nude|nudes|horny|slut|bitch|dick|pussy|fuck|asshole|bastard|blowjob|porn|penis|vagina|whore)\b/i,
} as const;

export const SCENE_PARTNER_ERROR_MESSAGES = {
  USER_ID_REQUIRED: 'User ID is required to operate a scene session.',
  SESSION_NOT_FOUND: 'Scene session not found.',
  NOT_SESSION_OWNER: 'You are not authorized to access or modify this scene session.',
  TARGET_USER_REQUIRED_FOR_MATCH: 'Target user ID is required for a match-based simulation.',
  CANNOT_SIMULATE_SELF: 'You cannot create a simulation with yourself.',
  SCENARIO_REQUIRED: 'A valid scenario selection or custom scenario prompt is required.',
  INVALID_STATUS_FOR_TURN: (status: string) =>
    `Cannot send a message to a session with status: ${status}. Session must be in progress.`,
  INVALID_STATUS_FOR_PAUSE: 'Only sessions that are currently in progress can be paused.',
  INVALID_STATUS_FOR_RESUME: 'Only paused sessions can be resumed.',
  INVALID_STATUS_FOR_COMPLETE: 'Session is already completed or cannot be concluded from its current status.',
  INVALID_STATUS_FOR_COACHING_TOGGLE: 'Cannot alter coaching mode for a completed rehearsal session.',
  DURATION_EXCEEDED:
    'Session has exceeded the maximum duration limit. Please conclude the session to view your summary.',
  MESSAGE_EMPTY: 'Message content cannot be empty.',
  MESSAGE_TOO_LONG: (max: number) => `Message content cannot exceed ${max} characters.`,
  SUBSCRIPTION_REQUIRED:
    'Scene Partner is a premium capability. An active subscription is required to start a rehearsal session.',
  SCENE_PARTNER_DISABLED: 'Scene Partner is currently disabled by system policy.',
  COACHING_MODE_DISABLED: 'Coaching mode is currently disabled by system policy.',
  GENERIC_SIMULATION_DISABLED: 'Generic simulations are currently disabled by system policy.',
  MATCH_BASED_SIMULATION_DISABLED: 'Match-based simulations are currently disabled by system policy.',
  USER_PROFILE_INELIGIBLE: 'Your profile must be active, visible, and eligible to start a Scene Partner session.',
  ACTIVE_SESSION_EXISTS:
    'You already have an active simulation session in progress. Please conclude or resume it before starting a new one.',
  SIMULATION_REPLY_EMPTY: 'AI simulation reply cannot be empty.',
  COACH_NOTE_REQUIRED: 'Coaching feedback note is required for the simulation turn.',
  COACH_OBSERVATION_REQUIRED: 'Coach observation cannot be empty.',
  COACH_TONE_REQUIRED: 'Coach tone assessment cannot be empty.',
  COACH_PACING_REQUIRED: 'Coach pacing assessment cannot be empty.',
  COACH_NEXT_TIP_REQUIRED: 'Coach next tip cannot be empty.',
  SCENARIO_ID_REQUIRED: 'Scenario ID is required.',
  SCENARIO_NOT_FOUND: 'Scenario not found.',
  INVALID_SCENARIO_TITLE_LENGTH: (min: number, max: number) =>
    `Scenario title must be between ${min} and ${max} characters.`,
  INVALID_SCENARIO_PROMPT_LENGTH: (min: number, max: number) =>
    `Scenario prompt context must be between ${min} and ${max} characters.`,
  CREATOR_USER_ID_REQUIRED: 'Custom scenario requires a creator user ID.',
  TARGET_PROFILE_UNAVAILABLE: 'Target match profile is unavailable or no longer interactable.',
  INAPPROPRIATE_CONTENT:
    'The scenario or message contains inappropriate language and violates MERGE community safety standards.',
  AI_CONFIG_ERROR: 'Gemini AI API key is missing or invalid in server configuration.',
  OPENROUTER_CONFIG_ERROR: 'OpenRouter AI API key is missing or invalid in server configuration.',
  AI_SERVICE_UNAVAILABLE: 'AI coaching service is currently unavailable. Please try again shortly.',
  AI_SAFETY_BLOCKED: 'Message was blocked by AI safety guardrails.',
  PREVIEW_SESSION_NOT_FOUND: 'Preview session not found.',
  NOT_PREVIEW_SESSION: 'The requested session is not an isolated preview session.',
  INVALID_PREVIEW_CONFIG: 'Either scenarioId or title and promptContext must be provided to start a preview.',
} as const;

export const SCENE_PARTNER_QUERY_DEFAULTS = {
  COUNT_ONLY_PAGE: 1,
  COUNT_ONLY_LIMIT: 1,
} as const;
