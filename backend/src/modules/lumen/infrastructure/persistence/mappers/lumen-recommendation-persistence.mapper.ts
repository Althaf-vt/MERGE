import { Types } from 'mongoose';
import { LumenRecommendation } from '../../../domain/entities/lumen-recommendation.entity';
import { LumenRecommendationAnalyticsSummary } from '../../../domain/interfaces/lumen-admin-query.types';
import { LUMEN_PERSISTENCE_CONFIG } from '../../constants/lumen-persistence.constants';
import { LumenRecommendationAggregateRow } from '../interfaces/lumen-persistence.types';
import { LumenRecommendationDocument } from '../lumen-recommendation.schema';

export class LumenRecommendationPersistenceMapper {
  public static toDomain(document: LumenRecommendationDocument): LumenRecommendation {
    return new LumenRecommendation({
      id: document._id.toString(),
      recommendationCode: document.recommendationCode,
      userId: document.userId.toString(),
      candidateId: document.candidateId.toString(),
      matchScore: document.matchScore,
      assessment: document.assessment,
      compatibilityHighlights: document.compatibilityHighlights ?? [],
      selectionReasons: document.selectionReasons ?? [],
      alignmentAreas: document.alignmentAreas ?? [],
      initialDraftMessage: document.initialDraftMessage ?? null,
      aiFallbackUsed: document.aiFallbackUsed ?? false,
      modelUsed: document.modelUsed,
      status: document.status,
      finalSentMessage: document.finalSentMessage ?? null,
      draftEdited: document.draftEdited ?? false,
      resultingConnectionId: document.resultingConnectionId ? document.resultingConnectionId.toString() : null,
      isInstantMatch: document.isInstantMatch ?? false,
      actedAt: document.actedAt ?? null,
      expiresAt: document.expiresAt,
      scheduledForLocalDate: document.scheduledForLocalDate,
      scheduledUtcHour: document.scheduledUtcHour,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }

  public static toDomainList(documents: LumenRecommendationDocument[]): LumenRecommendation[] {
    return documents.map((document) => LumenRecommendationPersistenceMapper.toDomain(document));
  }

  public static toPersistence(entity: LumenRecommendation): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      recommendationCode: snapshot.recommendationCode,
      userId: new Types.ObjectId(snapshot.userId),
      candidateId: new Types.ObjectId(snapshot.candidateId),
      matchScore: snapshot.matchScore,
      assessment: snapshot.assessment,
      compatibilityHighlights: snapshot.compatibilityHighlights,
      selectionReasons: snapshot.selectionReasons,
      alignmentAreas: snapshot.alignmentAreas,
      initialDraftMessage: snapshot.initialDraftMessage,
      aiFallbackUsed: snapshot.aiFallbackUsed,
      modelUsed: snapshot.modelUsed,
      status: snapshot.status,
      finalSentMessage: snapshot.finalSentMessage,
      draftEdited: snapshot.draftEdited,
      resultingConnectionId: snapshot.resultingConnectionId ? new Types.ObjectId(snapshot.resultingConnectionId) : null,
      isInstantMatch: snapshot.isInstantMatch,
      actedAt: snapshot.actedAt,
      expiresAt: snapshot.expiresAt,
      scheduledForLocalDate: snapshot.scheduledForLocalDate,
      scheduledUtcHour: snapshot.scheduledUtcHour,
    };
  }

  public static toAnalyticsSummary(row?: LumenRecommendationAggregateRow): LumenRecommendationAnalyticsSummary {
    if (!row) {
      return {
        totalRecommendations: 0,
        pendingCount: 0,
        approvedCount: 0,
        discardedCount: 0,
        expiredCount: 0,
        instantMatchCount: 0,
        draftEditedCount: 0,
        aiFallbackCount: 0,
        averageMatchScore: 0,
      };
    }

    return {
      totalRecommendations: row.totalRecommendations,
      pendingCount: row.pendingCount,
      approvedCount: row.approvedCount,
      discardedCount: row.discardedCount,
      expiredCount: row.expiredCount,
      instantMatchCount: row.instantMatchCount,
      draftEditedCount: row.draftEditedCount,
      aiFallbackCount: row.aiFallbackCount,
      averageMatchScore: Number(
        (row.averageMatchScore ?? 0).toFixed(LUMEN_PERSISTENCE_CONFIG.ANALYTICS_DECIMAL_PLACES),
      ),
    };
  }
}
