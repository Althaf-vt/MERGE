import {
  ReportAiSignal,
  ReportClaimStatus,
  ReporterTrustTier,
  ReportEvidenceScanStatus,
  ReportReason,
  ReportSanctionAction,
  ReportSeverityRank,
  ReportSource,
  ReportStatus,
} from '../enums/report.enums';

export interface ReportEvidenceEntry {
  readonly s3Key: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly scanStatus: ReportEvidenceScanStatus;
  readonly submittedAt: Date;
}

export interface ReportClaimDetailsData {
  readonly status: ReportClaimStatus;
  readonly claimedByAdminId: string | null;
  readonly claimedAt: Date | null;
  readonly claimExpiresAt: Date | null;
}

export interface ReportClaimDetailsSnapshot {
  readonly status: ReportClaimStatus;
  readonly claimedByAdminId: string | null;
  readonly claimedAt: Date | null;
  readonly claimExpiresAt: Date | null;
}

export interface ReportResolution {
  readonly actionTaken: ReportSanctionAction | null;
  readonly moderationNote: string | null;
  readonly resolvedByAdminId: string;
  readonly resolvedAt: Date;
  readonly parentResolutionReportId: string | null;
}

export interface CreateReportProps {
  readonly id?: string;
  readonly reportCode: string;
  readonly reporterId: string;
  readonly reportedUserId: string;
  readonly source: ReportSource;
  readonly sourceRefId?: string | null;
  readonly reason: ReportReason;
  readonly description?: string | null;
  readonly evidenceEntries?: readonly ReportEvidenceEntry[];
  readonly reporterTrustTier: ReporterTrustTier;
  readonly distinctOpenReporterCount: number;
  readonly hasInteractionContext?: boolean;
  readonly now?: Date;
}

export interface ReportData {
  readonly id: string;
  readonly reportCode: string;
  readonly reporterId: string;
  readonly reportedUserId: string;
  readonly source: ReportSource;
  readonly sourceRefId: string | null;
  readonly reason: ReportReason;
  readonly description: string | null;
  readonly evidenceEntries: readonly ReportEvidenceEntry[];
  readonly severityRank: ReportSeverityRank;
  readonly aiSignal: ReportAiSignal;
  readonly queuePriorityScore: number;
  readonly reporterTrustTier: ReporterTrustTier;
  readonly urgentAlertSentAt: Date | null;
  readonly status: ReportStatus;
  readonly claimDetails: ReportClaimDetailsData;
  readonly resolution: ReportResolution | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface AppendReportEvidenceParams {
  readonly reportId: string;
  readonly expectedVersion: number;
  readonly newEntries: readonly ReportEvidenceEntry[];
  readonly nextSeverityRank: ReportSeverityRank;
  readonly nextQueuePriorityScore: number;
  readonly now: Date;
}

export interface UpdateReportAiTriageParams {
  readonly reportId: string;
  readonly aiSignal: ReportAiSignal;
  readonly nextSeverityRank: ReportSeverityRank;
  readonly nextQueuePriorityScore: number;
  readonly now: Date;
}

export interface ResolveAndBulkCloseReportsParams {
  readonly report: ReportData;
  readonly expectedVersion: number;
  readonly relatedReportIdsToClose: readonly string[];
  readonly resolvedByAdminId: string;
  readonly actionTaken: ReportSanctionAction | null;
  readonly moderationNote: string | null;
  readonly now: Date;
}

export interface ResolveAndBulkCloseReportsResult {
  readonly resolvedReportId: string;
  readonly bulkClosedReportIds: readonly string[];
}

export interface ReportQueuePageQuery {
  readonly page: number;
  readonly limit: number;
  readonly status?: ReportStatus;
  readonly claimStatus?: ReportClaimStatus;
  readonly severityRank?: ReportSeverityRank;
  readonly source?: ReportSource;
  readonly claimedByAdminId?: string;
}

export interface ReportQueuePageResult<TReport> {
  readonly items: readonly TReport[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface ReportSnapshot {
  readonly id: string;
  readonly reportCode: string;
  readonly reporterId: string;
  readonly reportedUserId: string;
  readonly source: ReportSource;
  readonly sourceRefId: string | null;
  readonly reason: ReportReason;
  readonly description: string | null;
  readonly evidenceEntries: readonly ReportEvidenceEntry[];
  readonly severityRank: ReportSeverityRank;
  readonly aiSignal: ReportAiSignal;
  readonly queuePriorityScore: number;
  readonly reporterTrustTier: ReporterTrustTier;
  readonly urgentAlertSentAt: Date | null;
  readonly status: ReportStatus;
  readonly claimDetails: ReportClaimDetailsSnapshot;
  readonly resolution: ReportResolution | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
