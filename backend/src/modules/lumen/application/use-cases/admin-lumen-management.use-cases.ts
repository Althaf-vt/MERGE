import { Inject, Injectable } from '@nestjs/common';
import { LUMEN_ANALYTICS_CONSTANTS, LUMEN_PAGINATION_DEFAULTS } from '../../domain/constants/lumen.constants';
import {
  ILumenActivityLogRepository,
  LUMEN_ACTIVITY_LOG_REPOSITORY,
} from '../../domain/interfaces/lumen-activity-log-repository.interface';
import {
  ILumenRecommendationRepository,
  LUMEN_RECOMMENDATION_REPOSITORY,
} from '../../domain/interfaces/lumen-recommendation-repository.interface';
import {
  AdminLumenActivityResponseDto,
  AdminLumenAnalyticsResponseDto,
  AdminLumenRecommendationsResponseDto,
  AdminTriggerLumenResponseDto,
  GetAdminLumenActivityQueryDto,
  GetAdminLumenRecommendationsQueryDto,
} from '../dtos/lumen-admin.dto';
import {
  IGetAdminLumenActivityUseCase,
  IGetAdminLumenAnalyticsUseCase,
  IGetAdminLumenRecommendationsUseCase,
  ITriggerAdminLumenForUserUseCase,
} from '../interfaces/lumen-admin.use-cases.interface';
import {
  GENERATE_LUMEN_RECOMMENDATION_USE_CASE,
  IGenerateLumenRecommendationUseCase,
} from '../interfaces/lumen-scheduler.use-cases.interface';
import { LumenActivityLogDtoMapper } from '../mappers/lumen-activity-log-dto.mapper';
import { LumenRecommendationDtoMapper } from '../mappers/lumen-recommendation-dto.mapper';

@Injectable()
export class GetAdminLumenRecommendationsUseCase implements IGetAdminLumenRecommendationsUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
  ) {}

  async execute(query: GetAdminLumenRecommendationsQueryDto): Promise<AdminLumenRecommendationsResponseDto> {
    const result = await this._recommendationRepository.findPaginatedForAdmin({
      userId: query.userId,
      candidateId: query.candidateId,
      status: query.status,
      aiFallbackUsed: query.aiFallbackUsed,
      page: query.page ?? LUMEN_PAGINATION_DEFAULTS.DEFAULT_PAGE,
      limit: query.limit ?? LUMEN_PAGINATION_DEFAULTS.DEFAULT_LIMIT,
    });

    return LumenRecommendationDtoMapper.toAdminPaginatedResponseDto(result);
  }
}

@Injectable()
export class GetAdminLumenActivityUseCase implements IGetAdminLumenActivityUseCase {
  constructor(
    @Inject(LUMEN_ACTIVITY_LOG_REPOSITORY)
    private readonly _activityLogRepository: ILumenActivityLogRepository,
  ) {}

  async execute(query: GetAdminLumenActivityQueryDto): Promise<AdminLumenActivityResponseDto> {
    const result = await this._activityLogRepository.findPaginatedForAdmin({
      userId: query.userId,
      eventType: query.eventType,
      page: query.page ?? LUMEN_PAGINATION_DEFAULTS.DEFAULT_PAGE,
      limit: query.limit ?? LUMEN_PAGINATION_DEFAULTS.DEFAULT_LIMIT,
    });

    return LumenActivityLogDtoMapper.toAdminPaginatedResponseDto(result);
  }
}

@Injectable()
export class GetAdminLumenAnalyticsUseCase implements IGetAdminLumenAnalyticsUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
    @Inject(LUMEN_ACTIVITY_LOG_REPOSITORY)
    private readonly _activityLogRepository: ILumenActivityLogRepository,
  ) {}

  async execute(): Promise<AdminLumenAnalyticsResponseDto> {
    const [summary, eventBreakdown] = await Promise.all([
      this._recommendationRepository.getAnalyticsSummary(),
      this._activityLogRepository.getEventBreakdown(),
    ]);

    const approvalRate =
      summary.totalRecommendations > 0
        ? Number(
            (
              (summary.approvedCount / summary.totalRecommendations) *
              LUMEN_ANALYTICS_CONSTANTS.PERCENTAGE_BASE
            ).toFixed(LUMEN_ANALYTICS_CONSTANTS.DECIMAL_PLACES),
          )
        : 0;

    return {
      ...summary,
      approvalRate,
      eventBreakdown,
    };
  }
}

@Injectable()
export class TriggerAdminLumenForUserUseCase implements ITriggerAdminLumenForUserUseCase {
  constructor(
    @Inject(GENERATE_LUMEN_RECOMMENDATION_USE_CASE)
    private readonly _generateRecommendationUseCase: IGenerateLumenRecommendationUseCase,
  ) {}

  async execute(userId: string): Promise<AdminTriggerLumenResponseDto> {
    const result = await this._generateRecommendationUseCase.execute({ userId });
    return {
      triggered: result.generated,
      reason: result.reason,
      recommendationId: result.recommendationId,
    };
  }
}
