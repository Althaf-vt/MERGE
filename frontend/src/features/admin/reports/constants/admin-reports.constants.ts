import type {
    ReportAiSignal,
    ReportClaimStatus,
    ReportEvidenceScanStatus,
    ReportResolutionDecision,
    ReportSanctionAction,
    ReportSeverityRank,
    ReportStatus,
    ReporterTrustTier,
} from '../../../reports/types/report.types';
import type { SuspensionUnit } from '../types/admin-reports.types';

export const ADMIN_REPORT_POLICY = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MODERATION_NOTE_MAX_LENGTH: 2000,
    DEFAULT_SUSPENSION_DURATION: 7,
    DEFAULT_SUSPENSION_UNIT: 'DAYS' as SuspensionUnit,
    MIN_SUSPENSION_DURATION: 1,
} as const;

export const REPORT_STATUS_LABELS: Readonly<Record<ReportStatus, string>> = {
    PENDING: 'Pending',
    ACTIONED: 'Actioned',
    DISMISSED_NO_VIOLATION: 'Dismissed (No Violation)',
    DISMISSED_FALSE_OR_ABUSIVE: 'Dismissed (False / Abusive)',
    BULK_RESOLVED: 'Bulk Resolved',
};

export const REPORT_CLAIM_STATUS_LABELS: Readonly<Record<ReportClaimStatus, string>> = {
    UNCLAIMED: 'Unclaimed',
    CLAIMED: 'Claimed',
    RESOLVED: 'Resolved',
};

export const REPORT_SEVERITY_LABELS: Readonly<Record<ReportSeverityRank, string>> = {
    1: 'Low',
    2: 'Medium',
    3: 'High',
    4: 'Critical',
};

export const REPORT_AI_SIGNAL_LABELS: Readonly<Record<ReportAiSignal, string>> = {
    NOT_EVALUATED: 'Not Evaluated',
    CONFIRMED: 'AI Confirmed',
    UPGRADED_HIDDEN_RISK: 'AI Upgraded Risk',
    MISMATCH_OR_LOW_SIGNAL: 'Low Signal / Mismatch',
};

export const REPORTER_TRUST_LABELS: Readonly<Record<ReporterTrustTier, string>> = {
    NORMAL: 'Normal Trust',
    LOW_TRUST_REPORTER: 'Low Trust Reporter',
};

export const EVIDENCE_SCAN_STATUS_LABELS: Readonly<Record<ReportEvidenceScanStatus, string>> = {
    PENDING: 'Scanning',
    CLEAN: 'Clean',
    QUARANTINED: 'Quarantined',
};

export const RESOLUTION_DECISION_LABELS: Readonly<Record<ReportResolutionDecision, string>> = {
    SANCTION: 'Apply Sanction',
    DISMISS_NO_VIOLATION: 'Dismiss — No Violation',
    DISMISS_FALSE_OR_ABUSIVE: 'Dismiss — False / Abusive Report',
};

export const SANCTION_ACTION_LABELS: Readonly<Record<ReportSanctionAction, string>> = {
    WARN: 'Warn User',
    SUSPEND: 'Suspend User',
    BAN: 'Ban User Permanently',
};
