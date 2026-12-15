import { LumenActivityLog } from '../entities/lumen-activity-log.entity';
import { LumenRecommendation } from '../entities/lumen-recommendation.entity';
import { LumenActivityEventType, LumenRecommendationStatus } from '../enums/lumen.enums';

export interface UserLumenFeedQuery {
  userId: string;
  status?: LumenRecommendationStatus;
  page: number;
  limit: number;
}

export interface AdminLumenRecommendationsQuery {
  userId?: string;
  candidateId?: string;
  status?: LumenRecommendationStatus;
  aiFallbackUsed?: boolean;
  page: number;
  limit: number;
}

export interface PaginatedLumenRecommendationsResult {
  items: LumenRecommendation[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdminLumenActivityQuery {
  userId?: string;
  eventType?: LumenActivityEventType;
  page: number;
  limit: number;
}

export interface PaginatedLumenActivityLogsResult {
  items: LumenActivityLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface LumenRecommendationAnalyticsSummary {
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
}

export interface LumenActivityEventCount {
  eventType: LumenActivityEventType;
  count: number;
}
