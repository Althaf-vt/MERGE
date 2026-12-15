import { Inject, Injectable } from '@nestjs/common';
import {
  ILumenRecommendationRepository,
  LUMEN_RECOMMENDATION_REPOSITORY,
} from '../../domain/interfaces/lumen-recommendation-repository.interface';
import { IGetLumenDashboardMetricsUseCase } from '../interfaces/get-lumen-dashboard-metrics.use-case.interface';
import { FacadeLumenMetricsDto } from '../interfaces/lumen-metrics-facade.interface';
import { LumenMetricsDtoMapper } from '../mappers/lumen-metrics-dto.mapper';

@Injectable()
export class GetLumenDashboardMetricsUseCase implements IGetLumenDashboardMetricsUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
  ) {}

  async execute(): Promise<FacadeLumenMetricsDto> {
    const summary = await this._recommendationRepository.getAnalyticsSummary();
    return LumenMetricsDtoMapper.toFacadeDto(summary);
  }
}
