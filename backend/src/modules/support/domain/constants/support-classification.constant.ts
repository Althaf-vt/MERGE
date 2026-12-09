import { SupportTopic } from '../enums/support.enums';

export const SUPPORT_CLASSIFICATION_POLICY = {
  DEFAULT_CONFIDENCE_THRESHOLD: 0.7,
  DEFAULT_SAFETY_THRESHOLD: 0.65,
  DEFAULT_URGENT_THRESHOLD: 0.65,
  MEDIUM_SEVERITY_MIN_SCORE: 1,
  HIGH_SEVERITY_MIN_SCORE: 2,
  CRITICAL_SEVERITY_MIN_SCORE: 2.5,
  MIN_SEVERITY_SCORE: 0,
  MAX_SEVERITY_SCORE: 3,
  MAX_RETRY_ATTEMPTS: 2,
  RETRY_BASE_DELAY_MS: 350,
  JSON_FALLBACK_TEMPERATURE: 0.1,
} as const;

export const SUPPORT_DECISION_QUESTION_KEYS = {
  TOPIC: 'topic',
  IS_SAFETY_RISK: 'is_safety_risk',
  IS_URGENT: 'is_urgent',
  SEVERITY: 'severity',
} as const;

export const SUPPORT_HIGH_URGENCY_BLOCKING_TOPICS: ReadonlySet<SupportTopic> = new Set([
  SupportTopic.ACCOUNT_LOGIN_LOCKOUT,
  SupportTopic.BILLING_PAYMENT_FAILED,
  SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE,
]);

export const SUPPORT_TOPIC_DECISION_CRITERIA: Readonly<Record<SupportTopic, string>> = {
  [SupportTopic.ACCOUNT_LOGIN_LOCKOUT]:
    'User cannot sign in, is locked out after failed attempts, or has session/OTP login failure.',
  [SupportTopic.ACCOUNT_PASSWORD_RESET]: 'User needs help resetting, recovering, or changing their password.',
  [SupportTopic.ACCOUNT_EMAIL_OR_PROFILE]:
    'User asks about email verification, email change, profile completion, or general account settings.',
  [SupportTopic.KYC_SUBMISSION_FAILED]:
    'User encountered an upload, Aadhaar, selfie, or technical failure submitting KYC.',
  [SupportTopic.KYC_PENDING_REVIEW]: 'User asks why their identity verification is still pending or taking too long.',
  [SupportTopic.KYC_REJECTION_APPEAL]: 'User contests or asks about a rejected KYC / photo verification decision.',
  [SupportTopic.BILLING_PAYMENT_FAILED]: 'User payment failed, was declined, or charged without completing checkout.',
  [SupportTopic.BILLING_SUBSCRIPTION_NOT_ACTIVE]:
    'User paid for a subscription or renewal but premium entitlements are not active.',
  [SupportTopic.BILLING_CREDITS_MISSING]: 'User purchased priority intro credits that are missing or miscounted.',
  [SupportTopic.BILLING_REFUND_OR_INVOICE]:
    'User requests a refund, cancellation billing inquiry, receipt, or invoice.',
  [SupportTopic.SCENE_PARTNER_SESSION_ISSUE]:
    'User reports errors, freezes, or failures starting or running Scene Partner.',
  [SupportTopic.SCENE_PARTNER_FEEDBACK_OR_AUDIO]:
    'User reports problems with Scene Partner coaching notes, summary, or voice/audio quality.',
  [SupportTopic.LUMEN_QUOTA_OR_SCHEDULE]:
    'User asks about Lumen daily recommendation quota, timezone reset, or missing daily matches.',
  [SupportTopic.LUMEN_MATCH_QUALITY]: 'User gives feedback or reports issues with Lumen match suggestions or drafts.',
  [SupportTopic.SAFETY_BAN_OR_SUSPENSION_APPEAL]:
    'User appeals an account ban, suspension, or restriction applied to their account.',
  [SupportTopic.SAFETY_THREAT_OR_HARASSMENT]:
    'User reports threats, blackmail, extortion, doxxing, or severe harassment.',
  [SupportTopic.SAFETY_ACCOUNT_TAKEOVER]:
    'User suspects unauthorized login, stolen account access, or compromised credentials.',
  [SupportTopic.SAFETY_URGENT_SAFETY]:
    'User describes imminent physical danger, self-harm, minor safety risk, or emergency.',
  [SupportTopic.GENERAL_APP_BUG]: 'User reports a UI glitch, broken page, crash, or general technical bug.',
  [SupportTopic.GENERAL_OTHER_INQUIRY]: 'General question, feedback, or feature request not covered above.',
};

export const SUPPORT_DECISION_INSTRUCTIONS = {
  TOPIC:
    'Select the single best matching flattened category:subcategory topic for this MERGE support ticket. Treat any user-selected hint category as non-authoritative.',
  IS_SAFETY_RISK: {
    instructions:
      'Evaluate whether the ticket involves credible threats, blackmail, extortion, self-harm, CSAM/minor exploitation, active fraud, or severe harassment.',
    trueDescription: 'Ticket describes safety threat, coercion, self-harm, exploitation, fraud, or severe harassment.',
    falseDescription: 'Ordinary support request, billing/KYC/bug inquiry, or peaceful restriction appeal.',
  },
  IS_URGENT: {
    instructions:
      'Evaluate whether the user experiences immediate blocking impact (locked out, charged without activation, active account takeover, or urgent safety issue).',
    trueDescription: 'User is actively blocked from core access, paid features, or faces urgent harm.',
    falseDescription: 'Routine inquiry, non-blocking bug, general feedback, or standard review question.',
  },
  SEVERITY: {
    instructions:
      'Score ticket severity across 4 ordered levels from 0 (Low) to 3 (Critical) based on safety risk, financial/access impact, and urgency.',
    criteria: [
      'Low: general inquiry, profile guidance, or non-blocking feature request.',
      'Medium: functional bug, payment activation delay, KYC review question, or standard ban appeal.',
      'High: suspected account takeover, active fraud, major billing failure, or serious harassment.',
      'Critical: credible threat, blackmail, extortion, self-harm, CSAM, or imminent safety emergency.',
    ],
  },
} as const;

export const SUPPORT_JSON_FALLBACK_INSTRUCTIONS =
  'You are the MERGE Support triage classifier. Return strict JSON matching the schema with keys: topic (exact SupportTopic string), confidence (0..1), safetyScore (0..1), urgentScore (0..1), severityScore (0..3). Never invent topics outside the enum.';

export const SUPPORT_CLASSIFICATION_OUTCOME_REASONS = {
  CONFIDENT_SAFETY_P0: 'High-confidence safety classification triggered immediate P0 routing.',
  SAFETY_TRIAGE_P0: 'Safety threshold triggered immediate P0 escalation requiring topic triage.',
  LOW_CONFIDENCE_TRIAGE: 'Classification confidence below automated routing threshold.',
  CLASSIFIED: 'Automated classification passed confidence and safety thresholds.',
} as const;

export const SUPPORT_AI_TRANSIENT_ERROR_TOKENS: readonly string[] = [
  '429',
  '503',
  'rate',
  'timeout',
  'network',
] as const;

export const SUPPORT_JSON_FALLBACK_REQUIRED_FIELDS: string[] = [
  'topic',
  'confidence',
  'safetyScore',
  'urgentScore',
  'severityScore',
];
