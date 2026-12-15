export type LumenRecommendationStatus = 'PENDING' | 'APPROVED_AND_SENT' | 'DISCARDED' | 'EXPIRED';

export interface LumenCandidateSummaryDto {
    id: string;
    displayName: string;
    customLabel: string | null;
    profilePhotoUrl: string | null;
    age: number | null;
    city: string | null;
    country: string | null;
    isKycVerified: boolean;
    isPhotoVerified: boolean;
    isInteractable: boolean;
}

export interface LumenRecommendationDto {
    id: string;
    recommendationCode: string;
    userId: string;
    candidateId: string;
    matchScore: number;
    assessment: string;
    compatibilityHighlights: string[];
    selectionReasons: string[];
    alignmentAreas: string[];
    initialDraftMessage: string | null;
    aiFallbackUsed: boolean;
    modelUsed: string;
    status: LumenRecommendationStatus;
    finalSentMessage: string | null;
    draftEdited: boolean;
    resultingConnectionId: string | null;
    isInstantMatch: boolean;
    actedAt: string | null;
    expiresAt: string;
    scheduledForLocalDate: string;
    scheduledUtcHour: number;
    createdAt: string | null;
    updatedAt: string | null;
    candidate?: LumenCandidateSummaryDto | null;
}

export interface LumenQuotaStatusDto {
    lumenEnabled: boolean;
    dailyQuota: number;
    generatedToday: number;
    remainingToday: number;
    pendingCount: number;
    maxPendingBacklog: number;
}

export interface UserLumenFeedResponseDto {
    items: LumenRecommendationDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    quota: LumenQuotaStatusDto;
}

export interface UserLumenRecommendationDetailResponseDto {
    recommendation: LumenRecommendationDto;
    candidate: LumenCandidateSummaryDto | null;
}

export interface GetUserLumenFeedQuery {
    page?: number;
    limit?: number;
    status?: LumenRecommendationStatus;
}

export interface ToggleUserLumenPayload {
    enabled: boolean;
}

export interface ToggleUserLumenResponseDto {
    lumenEnabled: boolean;
    dailyMatchHours: number[];
}

export interface ApproveLumenRecommendationPayload {
    id: string;
    editedMessage?: string;
}

export interface ApproveLumenRecommendationResponseDto {
    recommendation: LumenRecommendationDto;
    connectionId: string;
    isMatch: boolean;
}

export interface DiscardLumenRecommendationResponseDto {
    recommendation: LumenRecommendationDto;
}
