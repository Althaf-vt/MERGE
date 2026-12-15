import type { LumenRecommendationDto, LumenRecommendationStatus } from '../../../lumen/types/lumen.types';

export type LumenActivityEventType =
    | 'SCHEDULE_RECONCILED'
    | 'GENERATED'
    | 'AI_FALLBACK_USED'
    | 'NO_ELIGIBLE_CANDIDATE'
    | 'SKIPPED_BACKLOG'
    | 'APPROVED'
    | 'DISCARDED'
    | 'EXPIRED';

export type LumenActivityMetadataValue = string | number | boolean | null;

export type LumenActivityMetadata = Record<string, LumenActivityMetadataValue>;

export interface LumenActivityLogDto {
    id: string;
    userId: string;
    candidateId: string | null;
    eventType: LumenActivityEventType;
    metadata: LumenActivityMetadata;
    createdAt: string | null;
}

export interface GetAdminLumenRecommendationsQuery {
    page?: number;
    limit?: number;
    userId?: string;
    candidateId?: string;
    status?: LumenRecommendationStatus;
    aiFallbackUsed?: boolean;
}

export interface GetAdminLumenActivityQuery {
    page?: number;
    limit?: number;
    userId?: string;
    eventType?: LumenActivityEventType;
}

export interface AdminLumenRecommendationsResponseDto {
    items: LumenRecommendationDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface AdminLumenActivityResponseDto {
    items: LumenActivityLogDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface AdminLumenEventCountDto {
    eventType: LumenActivityEventType;
    count: number;
}

export interface AdminLumenAnalyticsResponseDto {
    totalRecommendations: number;
    pendingCount: number;
    approvedCount: number;
    discardedCount: number;
    expiredCount: number;
    instantMatchCount: number;
    draftEditedCount: number;
    aiFallbackCount: number;
    averageMatchScore: number;
    approvalRate: number;
    eventBreakdown: AdminLumenEventCountDto[];
}

export interface AdminTriggerLumenResponseDto {
    triggered: boolean;
    reason: string;
    recommendationId: string | null;
}
