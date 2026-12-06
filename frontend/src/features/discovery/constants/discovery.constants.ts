import type {
    AdoptionPreferenceFilter,
    DietTypeFilter,
    DrinkingHabitFilter,
    ImmigrationReadinessFilter,
    RelationshipGoalFilter,
    SmokingHabitFilter,
} from '../types/discovery.types';

export const DISCOVERY_LOCKED_DEEP_COMPATIBILITY_SECTIONS: readonly string[] = [
    'Education Level',
    'Occupation & Income',
    'Height Range',
    'Diet & Lifestyle',
    'Adoption & Relocation',
];

export const DEFAULT_DISCOVERY_QUERY = {
    page: 1,
    limit: 20,
    isGlobal: false,
    radiusKm: 100,
} as const;

export const DISCOVERY_FILTER_BOUNDS = {
    DEFAULT_LIMIT: 20,
    MIN_AGE: 18,
    MAX_AGE: 80,
    DEFAULT_AGE_MIN: 18,
    DEFAULT_AGE_MAX: 45,
    MIN_OUTNESS_LEVEL: 1,
    MAX_OUTNESS_LEVEL: 5,
    MIN_HEIGHT_CM: 120,
    MAX_HEIGHT_CM: 240,
    DEFAULT_RADIUS_KM: 100,
    MAX_OCCUPATION_LENGTH: 80,
} as const;

export const VALID_DISCOVERY_RELATIONSHIP_GOALS: ReadonlySet<string> = new Set([
    'LONG_TERM_RELATIONSHIP',
    'MARRIAGE',
    'CASUAL_DATING',
    'FRIENDSHIP',
    'OPEN_TO_OPTIONS',
]);

export const DISCOVERY_RADIUS_OPTIONS: readonly number[] = [25, 50, 100, 250, 500];

export const DISCOVERY_OUTNESS_LEVELS: readonly number[] = [1, 2, 3, 4, 5];

export const DISCOVERY_GENDER_OPTIONS: readonly string[] = [
    'Women',
    'Men',
    'Non-Binary',
    'Transgender Man',
    'Transgender Woman',
    'Genderfluid',
    'Genderqueer',
    'Agender',
    'Two-Spirit',
    'Bisexual',
    'Lesbian',
    'Gay',
    'Pansexual',
    'Asexual',
    'Queer',
    'Demiguy',
    'Demigirl',
];

export const DISCOVERY_RELATIONSHIP_GOAL_OPTIONS: ReadonlyArray<{
    value: RelationshipGoalFilter;
    label: string;
}> = [
    { value: 'LONG_TERM_RELATIONSHIP', label: 'Long-Term' },
    { value: 'MARRIAGE', label: 'Marriage' },
    { value: 'CASUAL_DATING', label: 'Casual' },
    { value: 'FRIENDSHIP', label: 'Friendship' },
    { value: 'OPEN_TO_OPTIONS', label: 'Open to Options' },
];

export const DISCOVERY_ADOPTION_OPTIONS: ReadonlyArray<{
    value: AdoptionPreferenceFilter;
    label: string;
}> = [
    { value: 'YES', label: 'Yes' },
    { value: 'MAYBE', label: 'Maybe' },
    { value: 'NO', label: 'No' },
];

export const DISCOVERY_IMMIGRATION_OPTIONS: ReadonlyArray<{
    value: ImmigrationReadinessFilter;
    label: string;
}> = [
    { value: 'YES', label: 'Yes' },
    { value: 'OPEN_TO_DISCUSSION', label: 'Open to Discussion' },
    { value: 'NO', label: 'No' },
];

export const DISCOVERY_EDUCATION_OPTIONS: readonly string[] = [
    'High School',
    "Bachelor's Degree",
    "Master's Degree",
    'Doctorate / PhD',
    'Diploma / Vocational',
    'Other',
];

export const DISCOVERY_INCOME_OPTIONS: readonly string[] = [
    'Under ₹3 Lakhs',
    '₹3 - ₹6 Lakhs',
    '₹6 - ₹10 Lakhs',
    '₹10 - ₹15 Lakhs',
    '₹15 - ₹25 Lakhs',
    '₹25 - ₹50 Lakhs',
    '₹50 Lakhs+',
];

export const DISCOVERY_DIET_OPTIONS: ReadonlyArray<{
    value: DietTypeFilter;
    label: string;
}> = [
    { value: 'VEGETARIAN', label: 'Vegetarian' },
    { value: 'NON_VEGETARIAN', label: 'Non-Vegetarian' },
    { value: 'VEGAN', label: 'Vegan' },
    { value: 'PESCATARIAN', label: 'Pescatarian' },
    { value: 'EGGETARIAN', label: 'Eggetarian' },
    { value: 'HALAL', label: 'Halal' },
    { value: 'KETO', label: 'Keto' },
    { value: 'OTHER', label: 'Other' },
];

export const DISCOVERY_SMOKING_OPTIONS: ReadonlyArray<{
    value: SmokingHabitFilter;
    label: string;
}> = [
    { value: 'NO', label: 'No' },
    { value: 'OCCASIONALLY', label: 'Occasionally' },
    { value: 'YES', label: 'Yes' },
];

export const DISCOVERY_DRINKING_OPTIONS: ReadonlyArray<{
    value: DrinkingHabitFilter;
    label: string;
}> = [
    { value: 'NO', label: 'No' },
    { value: 'SOCIALLY', label: 'Socially' },
    { value: 'OCCASIONALLY', label: 'Occasionally' },
    { value: 'YES', label: 'Yes' },
];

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

export const SCROLL_CONFIG = {
    WHEEL_DELTA_THRESHOLD: 45,
    WHEEL_COOLDOWN_MS: 380,
    BROWSE_HINT_TEXT: 'Scroll or \u2191\u2193 to browse \u00B7 \u2190 Pass \u00B7 \u2192 Connect',
} as const;

export const DISCOVERY_PROFILE_SECTION_TITLES = {
    WHY_YOU_MATCH: 'Why You Match',
    ABOUT_ME: 'About Me',
    LIFESTYLE_BACKGROUND: 'Lifestyle & Background',
    IDENTITY_DETAILS: 'Identity Details',
    RELATIONSHIP_FAMILY: 'Relationship & Family',
    FUTURE_PLANS: 'Future Plans',
    MEDICAL_INFO: 'Medical Info',
    INTERESTS_VIBES: 'Interests & Vibes',
} as const;

export const DISCOVERY_MEDICAL_DISCLAIMER =
    'This information is self-declared and not verified by MERGE. Please confirm any important details directly with the user. The platform is not liable for false information or its consequences.';

export const DISCOVERY_VALUE_LABELS: Record<string, string> = {
    YES: 'Yes',
    NO: 'No',
    MAYBE: 'Maybe',
    OCCASIONALLY: 'Occasionally',
    SOCIALLY: 'Socially',
    PREFER_NOT_TO_SAY: 'Prefer not to say',
    VEGETARIAN: 'Vegetarian',
    NON_VEGETARIAN: 'Non-Vegetarian',
    VEGAN: 'Vegan',
    PESCATARIAN: 'Pescatarian',
    EGGETARIAN: 'Eggetarian',
    HALAL: 'Halal',
    KETO: 'Keto',
    OTHER: 'Other',
    LONG_TERM_RELATIONSHIP: 'Long-Term Relationship',
    MARRIAGE: 'Marriage',
    CASUAL_DATING: 'Casual Dating',
    FRIENDSHIP: 'Friendship',
    OPEN_TO_OPTIONS: 'Open to Options',
    SINGLE: 'Single',
    COMPLICATED: 'Complicated',
    SEPARATED: 'Separated',
    DIVORCED: 'Divorced',
    WIDOWED: 'Widowed',
    NEVER_MARRIED: 'Never Married',
    OPEN_TO_DISCUSSION: 'Open to discussion',
};

export const BLOCK_CANDIDATE_REASONS = [
    { value: 'PERSONAL_PREFERENCE', label: 'Personal preference' },
    { value: 'INAPPROPRIATE_MESSAGING', label: 'Inappropriate content or messaging' },
    { value: 'HARASSMENT', label: 'Harassment or uncomfortable behavior' },
    { value: 'FAKE_PROFILE', label: 'Suspected fake or misleading profile' },
    { value: 'OTHER', label: 'Other' },
] as const;

export const formatDiscoveryEnumLabel = (value: string | null | undefined): string | null => {
    if (!value) return null;
    return DISCOVERY_VALUE_LABELS[value] ?? value.replace(/_/g, ' ');
};

export const formatHeightDisplay = (heightCm: number | null | undefined): string | null => {
    if (!heightCm || heightCm <= 0) return null;
    const totalInches = Math.round(heightCm / 2.54);
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${feet}'${inches}" (${heightCm} cm)`;
};


