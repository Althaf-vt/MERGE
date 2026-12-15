import { Inject, Injectable } from '@nestjs/common';
import {
  ILumenRecommendationRepository,
  LUMEN_RECOMMENDATION_REPOSITORY,
} from '../../domain/interfaces/lumen-recommendation-repository.interface';
import { ISweepExpiredLumenRecommendationsUseCase } from '../interfaces/lumen-scheduler.use-cases.interface';

@Injectable()
export class SweepExpiredLumenRecommendationsUseCase implements ISweepExpiredLumenRecommendationsUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
  ) {}

  async execute(now: Date = new Date()): Promise<number> {
    return this._recommendationRepository.expireOverduePending(now);
  }
}
