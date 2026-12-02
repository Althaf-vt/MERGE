export const DEFAULT_DISCOVERY_QUERY = {
    page: 1,
    limit: 20,
    isGlobal: false,
} as const;

export const PRIORITY_INTRO_CONSTANTS = {
    CREDIT_COST: 1,
    MAX_CHARACTERS: 200,
} as const;

export const DISCOVERY_ACTION_LABELS = {
    PASS: 'Pass',
    REVIEW_LATER: 'Review Later',
    SHORTLIST: 'Shortlist',
    CONNECT: 'Connect',
    PRIORITY_INTRO: 'Priority Intro',
} as const;

export const SWIPE_CONFIG = {
    DISTANCE_THRESHOLD_PX: 110,
    VELOCITY_THRESHOLD_PX: 500,
    MAX_ROTATION_DEG: 14,
    DRAG_ROTATION_RANGE_PX: 220,
    STAMP_FADE_START_PX: 35,
    STAMP_FADE_END_PX: 120,
    EXIT_OFFSET_X: 520,
    EXIT_OFFSET_Y: -120,
    LIKE_STAMP_LABEL: 'LIKE',
    PASS_STAMP_LABEL: 'PASS',
} as const;

