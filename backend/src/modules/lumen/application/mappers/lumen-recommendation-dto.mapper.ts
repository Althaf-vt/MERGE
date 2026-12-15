import { PublicProfileSummaryDto } from '../../../users/application/interfaces/public-profile-facade.interface';
import { LumenRecommendation } from '../../domain/entities/lumen-recommendation.entity';
import { PaginatedLumenRecommendationsResult } from '../../domain/interfaces/lumen-admin-query.types';
import { AdminLumenRecommendationsResponseDto } from '../dtos/lumen-admin.dto';
import {
  ApproveLumenRecommendationResponseDto,
  DiscardLumenRecommendationResponseDto,
  LumenQuotaStatusDto,
  LumenRecommendationDto,
  UserLumenFeedResponseDto,
  UserLumenRecommendationDetailResponseDto,
} from '../dtos/lumen-user-responses.dto';

export class LumenRecommendationDtoMapper {
  private static buildCandidateSummary(
    candidate: PublicProfileSummaryDto | null,
    signedPhotoUrl?: string | null,
  ): PublicProfileSummaryDto | null {
    if (!candidate) {
      return null;
    }
    return signedPhotoUrl !== undefined ? { ...candidate, profilePhotoUrl: signedPhotoUrl } : candidate;
  }

  public static toDto(
    entity: LumenRecommendation,
    candidate?: PublicProfileSummaryDto | null,
    signedPhotoUrl?: string | null,
  ): LumenRecommendationDto {
    const snapshot = entity.toJSON();
    return {
      id: snapshot.id ?? '',
      recommendationCode: snapshot.recommendationCode,
      userId: snapshot.userId,
      candidateId: snapshot.candidateId,
      matchScore: snapshot.matchScore,
      assessment: snapshot.assessment,
      compatibilityHighlights: [...snapshot.compatibilityHighlights],
      selectionReasons: [...snapshot.selectionReasons],
      alignmentAreas: [...snapshot.alignmentAreas],
      initialDraftMessage: snapshot.initialDraftMessage,
      aiFallbackUsed: snapshot.aiFallbackUsed,
      modelUsed: snapshot.modelUsed,
      status: snapshot.status,
      finalSentMessage: snapshot.finalSentMessage,
      draftEdited: snapshot.draftEdited,
      resultingConnectionId: snapshot.resultingConnectionId,
      isInstantMatch: snapshot.isInstantMatch,
      actedAt: snapshot.actedAt,
      expiresAt: snapshot.expiresAt,
      scheduledForLocalDate: snapshot.scheduledForLocalDate,
      scheduledUtcHour: snapshot.scheduledUtcHour,
      createdAt: snapshot.createdAt ?? null,
      updatedAt: snapshot.updatedAt ?? null,
      ...(candidate !== undefined
        ? { candidate: LumenRecommendationDtoMapper.buildCandidateSummary(candidate, signedPhotoUrl) }
        : {}),
    };
  }

  public static toDtoList(entities: LumenRecommendation[]): LumenRecommendationDto[] {
    return entities.map((entity) => LumenRecommendationDtoMapper.toDto(entity));
  }

  public static toUserFeedResponseDto(
    result: PaginatedLumenRecommendationsResult,
    quota: LumenQuotaStatusDto,
    profilesMap: ReadonlyMap<string, PublicProfileSummaryDto> = new Map(),
    signedPhotoUrlsMap: ReadonlyMap<string, string | null> = new Map(),
  ): UserLumenFeedResponseDto {
    return {
      items: result.items.map((entity) => {
        const candidate = profilesMap.get(entity.candidateId) ?? null;
        const signedPhotoUrl = signedPhotoUrlsMap.get(entity.candidateId);
        return LumenRecommendationDtoMapper.toDto(entity, candidate, signedPhotoUrl);
      }),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      quota,
    };
  }

  public static toAdminPaginatedResponseDto(
    result: PaginatedLumenRecommendationsResult,
  ): AdminLumenRecommendationsResponseDto {
    return {
      items: LumenRecommendationDtoMapper.toDtoList(result.items),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  public static toUserDetailResponseDto(
    recommendation: LumenRecommendation,
    candidate: PublicProfileSummaryDto | null,
    signedPhotoUrl?: string | null,
  ): UserLumenRecommendationDetailResponseDto {
    return {
      recommendation: LumenRecommendationDtoMapper.toDto(recommendation),
      candidate: LumenRecommendationDtoMapper.buildCandidateSummary(candidate, signedPhotoUrl),
    };
  }

  public static toApproveResponseDto(
    recommendation: LumenRecommendation,
    connectionId: string,
    isMatch: boolean,
  ): ApproveLumenRecommendationResponseDto {
    return {
      recommendation: LumenRecommendationDtoMapper.toDto(recommendation),
      connectionId,
      isMatch,
    };
  }

  public static toDiscardResponseDto(recommendation: LumenRecommendation): DiscardLumenRecommendationResponseDto {
    return {
      recommendation: LumenRecommendationDtoMapper.toDto(recommendation),
    };
  }
}
