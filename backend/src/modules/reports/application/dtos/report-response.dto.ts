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
} from '../../domain/enums/report.enums';

export interface ReportEvidenceResponseDto {
  readonly s3Key: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly scanStatus: ReportEvidenceScanStatus;
  readonly submittedAt: Date;
}

export interface ReportClaimDetailsResponseDto {
  readonly status: ReportClaimStatus;
  readonly claimedByAdminId: string | null;
  readonly claimedAt: Date | null;
  readonly claimExpiresAt: Date | null;
}

export interface ReportResolutionResponseDto {
  readonly actionTaken: ReportSanctionAction | null;
  readonly moderationNote: string | null;
  readonly resolvedByAdminId: string;
  readonly resolvedAt: Date;
  readonly parentResolutionReportId: string | null;
}

export interface ReportSummaryResponseDto {
  readonly id: string;
  readonly reportCode: string;
  readonly reporterId: string;
  readonly reportedUserId: string;
  readonly source: ReportSource;
  readonly sourceRefId: string | null;
  readonly reason: ReportReason;
  readonly description: string | null;
  readonly evidenceCount: number;
  readonly evidenceEntries: readonly ReportEvidenceResponseDto[];
  readonly severityRank: ReportSeverityRank;
  readonly aiSignal: ReportAiSignal;
  readonly queuePriorityScore: number;
  readonly reporterTrustTier: ReporterTrustTier;
  readonly status: ReportStatus;
  readonly claimDetails: ReportClaimDetailsResponseDto;
  readonly resolution: ReportResolutionResponseDto | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface CreateReportResponseDto {
  readonly report: ReportSummaryResponseDto;
  readonly appendedToExisting: boolean;
  readonly blockedUser: boolean;
}
