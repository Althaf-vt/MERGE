import { LumenActivityEventType } from '../../../domain/enums/lumen.enums';

export interface LumenRecommendationAggregateRow {
  totalRecommendations: number;
  pendingCount: number;
  approvedCount: number;
  discardedCount: number;
  expiredCount: number;
  instantMatchCount: number;
  draftEditedCount: number;
  aiFallbackCount: number;
  averageMatchScore: number | null;
}

export interface LumenActivityEventAggregateRow {
  _id: LumenActivityEventType;
  count: number;
}
