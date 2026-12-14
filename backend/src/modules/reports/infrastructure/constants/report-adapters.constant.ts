export const REPORT_AI_TRIAGE_CONFIG = {
  API_VERSION: 'v1beta',
  MODEL_PREFIX: 'models/',
  THREAT_UPGRADE_THRESHOLD: 0.7,
  MISMATCH_LOW_THRESHOLD: 0.3,
  MIN_SEVERITY_SCORE: 1,
  MAX_SEVERITY_SCORE: 4,
  CRITICAL_SCORE_THRESHOLD: 3.5,
  HIGH_SCORE_THRESHOLD: 2.5,
  MEDIUM_SCORE_THRESHOLD: 1.5,
  DEFAULT_NOUL_ABSENT_SCORE: 0,
  DEFAULT_NOUL_MATCH_SCORE: 1,
} as const;

export const REPORT_AI_QUESTION_KEYS = {
  HAS_THREAT_OR_EXTORTION: 'has_threat_or_extortion',
  HAS_HARASSMENT_OR_HATE: 'has_harassment_or_hate',
  MATCHES_CLAIMED_SEVERITY: 'matches_claimed_severity',
  RECOMMENDED_SEVERITY: 'recommended_severity',
} as const;

export const REPORT_AI_DECISION_CRITERIA = {
  HAS_THREAT_OR_EXTORTION: {
    instructions: 'Determine whether the user report text describes threats, blackmail, extortion, or severe coercion.',
    trueDescription: 'The report text describes explicit threats, blackmail, extortion, or severe safety coercion.',
    falseDescription: 'The report text does not describe threats, blackmail, or extortion.',
  },
  HAS_HARASSMENT_OR_HATE: {
    instructions: 'Determine whether the user report text describes targeted harassment, hate speech, or abuse.',
    trueDescription: 'The report text describes targeted harassment, hate speech, or repeated abuse.',
    falseDescription: 'The report text does not describe harassment or hate speech.',
  },
  MATCHES_CLAIMED_SEVERITY: {
    instructions: 'Determine whether the report text plausibly supports the severity of the selected report reason.',
    trueDescription: 'The text is consistent with or supports the selected report reason.',
    falseDescription: 'The text is trivial, unrelated, or clearly mismatches a severe report reason.',
  },
  RECOMMENDED_SEVERITY: {
    instructions: 'Rate the safety severity of the report text on a scale from 1 (low) to 4 (critical).',
    criteria: [
      '1 = Low severity (spam, minor annoyance, or non-abusive mismatch)',
      '2 = Medium severity (impersonation or moderate policy concern)',
      '3 = High severity (harassment, hate, or financial scam)',
      '4 = Critical severity (threats, blackmail, non-consensual explicit content, or underage concern)',
    ],
  },
} as const;

export const REPORT_EVIDENCE_PRESIGN_CONFIG = {
  EXPIRY_SECONDS: 300,
  CONTENT_DISPOSITION: 'attachment',
} as const;
