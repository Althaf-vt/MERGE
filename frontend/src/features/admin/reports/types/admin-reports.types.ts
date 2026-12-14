import type {
    ReportClaimStatus,
    ReportEvidenceScanStatus,
    ReportResolutionDecision,
    ReportSanctionAction,
    ReportSeverityRank,
    ReportSource,
    ReportStatus,
    ReportSummaryResponseDto,
} from '../../../reports/types/report.types';

export type SuspensionUnit = 'HOURS' | 'DAYS';

export interface GetAdminReportsQueryParams {
    page?: number;
    limit?: number;
    status?: ReportStatus;
    claimStatus?: ReportClaimStatus;
    severityRank?: ReportSeverityRank;
    source?: ReportSource;
    claimedByAdminId?: string;
}

export interface ResolveReportPayload {
    decision: ReportResolutionDecision;
    actionTaken?: ReportSanctionAction;
    suspensionDuration?: number;
    suspensionUnit?: SuspensionUnit;
    moderationNote?: string;
    relatedReportIdsToClose?: string[];
}

export interface AdminReportQueueItemDto {
    readonly report: ReportSummaryResponseDto;
    readonly openReportCount: number;
    readonly isUrgentUnclaimed: boolean;
}

export interface AdminReportQueueResponseDto {
    readonly items: readonly AdminReportQueueItemDto[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}

export interface AdminReportEvidencePresignedDto {
    readonly s3Key: string;
    readonly mimeType: string;
    readonly sizeBytes: number;
    readonly scanStatus: ReportEvidenceScanStatus;
    readonly submittedAt: string;
    readonly downloadUrl: string | null;
}

export interface ReportChatContextConversationDto {
    readonly conversationId: string;
    readonly participantIds: readonly [string, string];
    readonly status: string;
    readonly lastMessageAt: string | null;
}

export interface ReportChatContextCallDto {
    readonly callId: string;
    readonly conversationId: string;
    readonly callerId: string;
    readonly calleeId: string;
    readonly callType: 'AUDIO' | 'VIDEO';
    readonly status: string;
    readonly durationSeconds: number;
    readonly endReason: string | null;
    readonly createdAt: string;
}

export interface ReportChatCallContextDto {
    readonly conversation: ReportChatContextConversationDto | null;
    readonly call: ReportChatContextCallDto | null;
}

export interface ReportPublicProfileSummaryDto {
    readonly id: string;
    readonly displayName: string;
    readonly customLabel: string | null;
    readonly profilePhotoUrl: string | null;
    readonly age: number | null;
    readonly city: string | null;
    readonly country: string | null;
    readonly isKycVerified: boolean;
    readonly isPhotoVerified: boolean;
    readonly isInteractable: boolean;
}

export interface AdminReportDetailResponseDto {
    readonly report: ReportSummaryResponseDto;
    readonly openReportCount: number;
    readonly isUrgentUnclaimed: boolean;
    readonly platformContext: ReportChatCallContextDto | null;
    readonly reportedUserProfile: ReportPublicProfileSummaryDto | null;
    readonly reporterProfile: ReportPublicProfileSummaryDto | null;
    readonly presignedEvidence: readonly AdminReportEvidencePresignedDto[];
    readonly otherOpenReports: readonly ReportSummaryResponseDto[];
    readonly pastReportHistory: readonly ReportSummaryResponseDto[];
}

export interface ResolveReportResponseDto {
    readonly report: ReportSummaryResponseDto;
    readonly bulkClosedReportIds: readonly string[];
    readonly appliedSanction: ReportSanctionAction | null;
}
