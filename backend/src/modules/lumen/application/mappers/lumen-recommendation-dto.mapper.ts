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
  public static toDto(entity: LumenRecommendation): LumenRecommendationDto {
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
    };
  }

  public static toDtoList(entities: LumenRecommendation[]): LumenRecommendationDto[] {
    return entities.map((entity) => LumenRecommendationDtoMapper.toDto(entity));
  }

  public static toUserFeedResponseDto(
    result: PaginatedLumenRecommendationsResult,
    quota: LumenQuotaStatusDto,
  ): UserLumenFeedResponseDto {
    return {
      items: LumenRecommendationDtoMapper.toDtoList(result.items),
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
      candidate:
        candidate && signedPhotoUrl !== undefined
          ? {
              ...candidate,
              profilePhotoUrl: signedPhotoUrl,
            }
          : candidate,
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
