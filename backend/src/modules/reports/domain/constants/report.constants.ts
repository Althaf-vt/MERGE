import {
  ALLOWED_IMAGE_MIME_TYPES,
  DEFAULT_MAX_ATTACHMENT_BYTES,
} from '../../../../shared/domain/constants/file-validation.constant';
import { ReportAiSignal, ReportReason, ReportSeverityRank } from '../enums/report.enums';

export const REPORT_POLICY = {
  REPORT_CODE_PREFIX: 'MRG-RPT',
  REPORT_CODE_RANDOM_BYTES: 3,
  INITIAL_VERSION: 1,
  DESCRIPTION_MIN_LENGTH: 5,
  DESCRIPTION_MAX_LENGTH: 2000,
  MODERATION_NOTE_MAX_LENGTH: 2000,
  MAX_EVIDENCE_PER_REPORT: 5,
  MAX_EVIDENCE_SIZE_BYTES: DEFAULT_MAX_ATTACHMENT_BYTES,
  ALLOWED_EVIDENCE_MIME_TYPES: ALLOWED_IMAGE_MIME_TYPES,
  REPEAT_OFFENDER_BUMP_THRESHOLD: 3,
  CRITICAL_UNCLAIMED_SLA_MINUTES: 20,
  LOW_TRUST_FALSE_REPORT_THRESHOLD: 2,
  SANCTION_REVIEW_FALSE_REPORT_THRESHOLD: 3,
  DAILY_LIMIT_NORMAL_REPORTER: 15,
  DAILY_LIMIT_LOW_TRUST_REPORTER: 3,
  RATE_LIMIT_WINDOW_SECONDS: 86_400,
  EVIDENCE_STORAGE_PREFIX: 'report-evidence',
  EVIDENCE_UPLOAD_FIELD: 'evidence',
  DEFAULT_SUSPENSION_DURATION_DAYS: 7,
  DEFAULT_SUSPENSION_UNIT: 'DAYS',
  MIN_SUSPENSION_DURATION: 1,
  ALLOWED_SUSPENSION_UNITS: ['HOURS', 'DAYS'],
} as const;

export const REPORT_REASON_BASE_SEVERITY: Readonly<Record<ReportReason, ReportSeverityRank>> = {
  [ReportReason.THREATS_OR_BLACKMAIL]: ReportSeverityRank.CRITICAL,
  [ReportReason.NON_CONSENSUAL_NUDITY_OR_EXPLICIT]: ReportSeverityRank.CRITICAL,
  [ReportReason.UNDERAGE_CONCERN]: ReportSeverityRank.CRITICAL,
  [ReportReason.HARASSMENT_OR_HATE]: ReportSeverityRank.HIGH,
  [ReportReason.SCAM_OR_FINANCIAL_FRAUD]: ReportSeverityRank.HIGH,
  [ReportReason.FAKE_PROFILE_OR_IMPERSONATION]: ReportSeverityRank.MEDIUM,
  [ReportReason.SPAM_OR_SOLICITATION]: ReportSeverityRank.LOW,
  [ReportReason.OTHER]: ReportSeverityRank.LOW,
};

export const REPORT_QUEUE_SCORING = {
  SEVERITY_MULTIPLIER: 1000,
  AI_SIGNAL_WEIGHTS: {
    [ReportAiSignal.UPGRADED_HIDDEN_RISK]: 250,
    [ReportAiSignal.CONFIRMED]: 200,
    [ReportAiSignal.NOT_EVALUATED]: 100,
    [ReportAiSignal.MISMATCH_OR_LOW_SIGNAL]: -300,
  } as Readonly<Record<ReportAiSignal, number>>,
  EVIDENCE_OR_CALL_BONUS: 120,
  DISTINCT_REPORTER_BONUS_PER_REPORT: 60,
  MAX_DISTINCT_REPORTER_BONUS: 300,
  LOW_TRUST_REPORTER_PENALTY: -250,
} as const;

export const REPORT_TIME_MS = {
  MS_PER_SECOND: 1_000,
  MS_PER_MINUTE: 60_000,
} as const;

export const REPORT_PAGINATION_DEFAULTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MIN_LIMIT: 1,
  MAX_LIMIT: 100,
} as const;

export const REPORT_CRITICAL_SAFETY_KEYWORDS: readonly string[] = [
  'blackmail',
  'extort',
  'extortion',
  'kill',
  'suicide',
  'self-harm',
  'underage',
  'minor',
  'child',
  'revenge porn',
  'non-consensual',
] as const;
