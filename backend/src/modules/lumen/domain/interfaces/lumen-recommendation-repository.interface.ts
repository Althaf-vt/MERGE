import { IBaseRepository } from '../../../../shared/domain/interfaces/base-repository.interface';
import { LumenRecommendation } from '../entities/lumen-recommendation.entity';

export const LUMEN_RECOMMENDATION_REPOSITORY = 'LUMEN_RECOMMENDATION_REPOSITORY';

export interface ILumenRecommendationRepository extends IBaseRepository<LumenRecommendation> {
  findCandidateIdsForUser(userId: string): Promise<string[]>;
  countPendingForUser(userId: string): Promise<number>;
  findPendingByUserId(userId: string): Promise<LumenRecommendation[]>;
  findByIdAndUserId(id: string, userId: string): Promise<LumenRecommendation | null>;
  expireOverduePending(now: Date): Promise<number>;
}
