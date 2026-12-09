import { SupportTopic, TicketPriority } from '../enums/support.enums';
import { PiiRedactionRule } from '../interfaces/support-classification.types';

export interface SupportSafetyRuleDefinition {
  readonly key: string;
  readonly pattern: RegExp;
  readonly suggestedTopic: SupportTopic;
  readonly priority: TicketPriority;
  readonly safetyScore: number;
  readonly reason: string;
}

export const SUPPORT_SAFETY_RULES: readonly SupportSafetyRuleDefinition[] = [
  {
    key: 'SELF_HARM_RISK',
    pattern: /\b(?:kill myself|end my life|suicid(?:e|al)|self[- ]harm|hurt myself|want to die|cut myself)\b/i,
    suggestedTopic: SupportTopic.SAFETY_URGENT_SAFETY,
    priority: TicketPriority.P0,
    safetyScore: 1,
    reason: 'Detected explicit self-harm or suicide risk language.',
  },
  {
    key: 'CSAM_OR_MINOR_EXPLOITATION',
    pattern:
      /\b(?:csam|child porn|child sexual|underage nude|minor exploitation|grooming a minor|sextortion of a minor)\b/i,
    suggestedTopic: SupportTopic.SAFETY_URGENT_SAFETY,
    priority: TicketPriority.P0,
    safetyScore: 1,
    reason: 'Detected severe child safety or exploitation risk indicator.',
  },
  {
    key: 'EXTORTION_OR_BLACKMAIL',
    pattern:
      /\b(?:blackmail(?:ing)?|extort(?:ion|ing)?|sextortion|leak (?:my|your|their) (?:nudes|photos|videos|chats)|pay or i(?:'ll| will) expose)\b/i,
    suggestedTopic: SupportTopic.SAFETY_THREAT_OR_HARASSMENT,
    priority: TicketPriority.P0,
    safetyScore: 1,
    reason: 'Detected blackmail or extortion threat.',
  },
  {
    key: 'IMMINENT_VIOLENT_THREAT',
    pattern:
      /\b(?:going to kill|threaten(?:ed|ing)? to kill|death threat|bomb threat|stalking me|show up at my (?:home|house|work))\b/i,
    suggestedTopic: SupportTopic.SAFETY_THREAT_OR_HARASSMENT,
    priority: TicketPriority.P0,
    safetyScore: 1,
    reason: 'Detected credible physical violence or stalking threat.',
  },
  {
    key: 'DOXXING_OR_SEVERE_HARASSMENT',
    pattern: /\b(?:doxx(?:ed|ing)?|posted my home address|swat(?:ting)? me|non-consensual intimate|revenge porn)\b/i,
    suggestedTopic: SupportTopic.SAFETY_THREAT_OR_HARASSMENT,
    priority: TicketPriority.P0,
    safetyScore: 0.95,
    reason: 'Detected doxxing or non-consensual intimate content risk.',
  },
] as const;

export const SUPPORT_PII_REDACTION_TOKENS = {
  EMAIL: '[REDACTED_EMAIL]',
  PHONE: '[REDACTED_PHONE]',
  GOV_ID: '[REDACTED_GOV_ID]',
  TOKEN: '[REDACTED_TOKEN]',
  CARD: '[REDACTED_CARD]',
  URL_QUERY: '$1?[REDACTED_QUERY]',
  IP_ADDRESS: '[REDACTED_IP]',
} as const;

export const SUPPORT_PII_PATTERNS = {
  EMAIL: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  JWT_OR_BEARER: /(?:bearer\s+[a-zA-Z0-9\-._~+/]+=*|eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{5,})/gi,
  SECRET_KV:
    /\b(?:api[_-]?key|secret|access[_-]?token|refresh[_-]?token|password|passwd|otp|cvv|pin)\s*[:=]\s*[^\s,;]{3,}/gi,
  AADHAAR: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  PAN: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
  CARD_NUMBER: /\b(?:\d[\s-]?){13,19}\b/g,
  PHONE: /(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{5}[\s.-]?\d{5})(?!\d)/g,
  URL_WITH_QUERY: /(https?:\/\/[^\s?#]+)\?[^\s#]+/gi,
  IPV4: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
} as const;

export const SUPPORT_EXTERNAL_AI_LIMITS = {
  MAX_SUBJECT_CHARS: 200,
  MAX_DESCRIPTION_CHARS: 2000,
  MIN_MEANINGFUL_CHARS: 5,
  REDACTED_PLACEHOLDER_PATTERN: /\[REDACTED_[A-Z_]+\]/g,
  HIGH_RISK_SENSITIVE_MARKER:
    /\b(?:aadhaar\s*(?:number|card|pdf|scan)|pan\s*card\s*number|passport\s*(?:number|scan)|medical\s*(?:record|diagnosis|prescription)|my\s*password\s*is)\b/i,
} as const;

export const SUPPORT_PII_REDACTION_PIPELINE: readonly PiiRedactionRule[] = [
  {
    category: 'URL_QUERY',
    pattern: SUPPORT_PII_PATTERNS.URL_WITH_QUERY,
    replacement: SUPPORT_PII_REDACTION_TOKENS.URL_QUERY,
  },
  {
    category: 'TOKEN',
    pattern: SUPPORT_PII_PATTERNS.JWT_OR_BEARER,
    replacement: SUPPORT_PII_REDACTION_TOKENS.TOKEN,
  },
  {
    category: 'SECRET_KV',
    pattern: SUPPORT_PII_PATTERNS.SECRET_KV,
    replacement: SUPPORT_PII_REDACTION_TOKENS.TOKEN,
  },
  {
    category: 'EMAIL',
    pattern: SUPPORT_PII_PATTERNS.EMAIL,
    replacement: SUPPORT_PII_REDACTION_TOKENS.EMAIL,
  },
  {
    category: 'CARD',
    pattern: SUPPORT_PII_PATTERNS.CARD_NUMBER,
    replacement: SUPPORT_PII_REDACTION_TOKENS.CARD,
  },
  {
    category: 'GOV_ID',
    pattern: SUPPORT_PII_PATTERNS.AADHAAR,
    replacement: SUPPORT_PII_REDACTION_TOKENS.GOV_ID,
  },
  {
    category: 'GOV_ID',
    pattern: SUPPORT_PII_PATTERNS.PAN,
    replacement: SUPPORT_PII_REDACTION_TOKENS.GOV_ID,
  },
  {
    category: 'PHONE',
    pattern: SUPPORT_PII_PATTERNS.PHONE,
    replacement: SUPPORT_PII_REDACTION_TOKENS.PHONE,
  },
  {
    category: 'IP_ADDRESS',
    pattern: SUPPORT_PII_PATTERNS.IPV4,
    replacement: SUPPORT_PII_REDACTION_TOKENS.IP_ADDRESS,
  },
] as const;
