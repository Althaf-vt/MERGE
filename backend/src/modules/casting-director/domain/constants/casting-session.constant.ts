export const CASTING_SESSION_POLICY = {
  DEFAULT_MAX_TURNS: 7,
  DASHBOARD_METRICS_WINDOW_DAYS: 30,
  MS_PER_DAY: 86_400_000,
} as const;

export const CASTING_SESSION_DIALOGUE = {
  CLOSING_REMARK: 'Thank you for sharing all of that. I have everything I need to analyze your profile!',
  DEFAULT_OPENING_FALLBACK: 'Hello! What does a perfect Sunday look like for you?',
  DEFAULT_FOLLOW_UP_FALLBACK: 'That is fascinating. Tell me more about how that impacts your relationships?',
  DEFAULT_SUMMARY_FALLBACK: 'An introspective individual valuing deep connections.',
} as const;
