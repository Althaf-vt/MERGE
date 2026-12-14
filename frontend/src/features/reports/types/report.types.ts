export type ReportSource = 'PROFILE' | 'CHAT' | 'AUDIO_CALL' | 'VIDEO_CALL';

export type ReportReason =
    | 'THREATS_OR_BLACKMAIL'
    | 'NON_CONSENSUAL_NUDITY_OR_EXPLICIT'
    | 'UNDERAGE_CONCERN'
    | 'HARASSMENT_OR_HATE'
    | 'SCAM_OR_FINANCIAL_FRAUD'
    | 'FAKE_PROFILE_OR_IMPERSONATION'
    | 'SPAM_OR_SOLICITATION'
    | 'OTHER';

export type ReportSeverityRank = 1 | 2 | 3 | 4;

export type ReportStatus =
    'PENDING' | 'ACTIONED' | 'DISMISSED_NO_VIOLATION' | 'DISMISSED_FALSE_OR_ABUSIVE' | 'BULK_RESOLVED';

export type ReportClaimStatus = 'UNCLAIMED' | 'CLAIMED' | 'RESOLVED';

export type ReportAiSignal = 'NOT_EVALUATED' | 'CONFIRMED' | 'UPGRADED_HIDDEN_RISK' | 'MISMATCH_OR_LOW_SIGNAL';

export type ReporterTrustTier = 'NORMAL' | 'LOW_TRUST_REPORTER';

export type ReportEvidenceScanStatus = 'PENDING' | 'CLEAN' | 'QUARANTINED';

export type ReportSanctionAction = 'WARN' | 'SUSPEND' | 'BAN';

export type ReportResolutionDecision = 'DISMISS_NO_VIOLATION' | 'DISMISS_FALSE_OR_ABUSIVE' | 'SANCTION';

export interface ReportEvidenceResponseDto {
    readonly s3Key: string;
    readonly mimeType: string;
    readonly sizeBytes: number;
    readonly scanStatus: ReportEvidenceScanStatus;
    readonly submittedAt: string;
}

export interface ReportClaimDetailsResponseDto {
    readonly status: ReportClaimStatus;
    readonly claimedByAdminId: string | null;
    readonly claimedAt: string | null;
    readonly claimExpiresAt: string | null;
}

export interface ReportResolutionResponseDto {
    readonly actionTaken: ReportSanctionAction | null;
    readonly moderationNote: string | null;
    readonly resolvedByAdminId: string;
    readonly resolvedAt: string;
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
    readonly createdAt: string;
    readonly updatedAt: string;
}

export interface CreateReportResponseDto {
    readonly report: ReportSummaryResponseDto;
    readonly appendedToExisting: boolean;
    readonly blockedUser: boolean;
}

export interface CreateReportPayload {
    reportedUserId: string;
    source: ReportSource;
    sourceRefId?: string;
    reason: ReportReason;
    description?: string;
    blockUser?: boolean;
    evidenceFiles?: File[];
}
