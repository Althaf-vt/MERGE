import { Types } from 'mongoose';
import { LumenRecommendation } from '../../../domain/entities/lumen-recommendation.entity';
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
}
