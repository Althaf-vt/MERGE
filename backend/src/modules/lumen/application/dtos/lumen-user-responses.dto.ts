import { PublicProfileSummaryDto } from '../../../users/application/interfaces/public-profile-facade.interface';
import { LumenRecommendationStatus } from '../../domain/enums/lumen.enums';

export interface LumenRecommendationDto {
  readonly id: string;
  readonly recommendationCode: string;
  readonly userId: string;
  readonly candidateId: string;
  readonly matchScore: number;
  readonly assessment: string;
  readonly compatibilityHighlights: readonly string[];
  readonly selectionReasons: readonly string[];
  readonly alignmentAreas: readonly string[];
  readonly initialDraftMessage: string | null;
  readonly aiFallbackUsed: boolean;
  readonly modelUsed: string;
  readonly status: LumenRecommendationStatus;
  readonly finalSentMessage: string | null;
  readonly draftEdited: boolean;
  readonly resultingConnectionId: string | null;
  readonly isInstantMatch: boolean;
  readonly actedAt: Date | null;
  readonly expiresAt: Date;
  readonly scheduledForLocalDate: string;
  readonly scheduledUtcHour: number;
  readonly createdAt: Date | null;
  readonly updatedAt: Date | null;
  readonly candidate?: PublicProfileSummaryDto | null;
}

export interface LumenQuotaStatusDto {
  readonly lumenEnabled: boolean;
  readonly dailyQuota: number;
  readonly generatedToday: number;
  readonly remainingToday: number;
  readonly pendingCount: number;
  readonly maxPendingBacklog: number;
}

export interface UserLumenFeedResponseDto {
  readonly items: LumenRecommendationDto[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly quota: LumenQuotaStatusDto;
}

export interface UserLumenRecommendationDetailResponseDto {
  readonly recommendation: LumenRecommendationDto;
  readonly candidate: PublicProfileSummaryDto | null;
}

export interface ToggleUserLumenResponseDto {
  readonly lumenEnabled: boolean;
  readonly dailyMatchHours: number[];
}

export interface ApproveLumenRecommendationResponseDto {
  readonly recommendation: LumenRecommendationDto;
  readonly connectionId: string;
  readonly isMatch: boolean;
}

export interface DiscardLumenRecommendationResponseDto {
  readonly recommendation: LumenRecommendationDto;
}
