import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  CONNECTIONS_FACADE,
  IConnectionsFacade,
} from '../../../connections/application/interfaces/connections-facade.interface';
import { LUMEN_ERROR_MESSAGES } from '../../domain/constants/lumen-error-messages.constant';
import { LumenActivityLog } from '../../domain/entities/lumen-activity-log.entity';
import { LumenActivityEventType } from '../../domain/enums/lumen.enums';
import {
  ILumenActivityLogRepository,
  LUMEN_ACTIVITY_LOG_REPOSITORY,
} from '../../domain/interfaces/lumen-activity-log-repository.interface';
import {
  ILumenRecommendationRepository,
  LUMEN_RECOMMENDATION_REPOSITORY,
} from '../../domain/interfaces/lumen-recommendation-repository.interface';
import { ApproveLumenRecommendationDto } from '../dtos/lumen-user-requests.dto';
import {
  ApproveLumenRecommendationResponseDto,
  DiscardLumenRecommendationResponseDto,
} from '../dtos/lumen-user-responses.dto';
import {
  IApproveLumenRecommendationUseCase,
  IDiscardLumenRecommendationUseCase,
} from '../interfaces/lumen-user.use-cases.interface';
import { LumenRecommendationDtoMapper } from '../mappers/lumen-recommendation-dto.mapper';

@Injectable()
export class ApproveLumenRecommendationUseCase implements IApproveLumenRecommendationUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
    @Inject(LUMEN_ACTIVITY_LOG_REPOSITORY)
    private readonly _activityLogRepository: ILumenActivityLogRepository,
    @Inject(CONNECTIONS_FACADE) private readonly _connectionsFacade: IConnectionsFacade,
  ) {}

  async execute(
    userId: string,
    recommendationId: string,
    dto: ApproveLumenRecommendationDto,
  ): Promise<ApproveLumenRecommendationResponseDto> {
    const recommendation = await this._recommendationRepository.findByIdAndUserId(recommendationId, userId);
    if (!recommendation) {
      throw new DomainException(
        ErrorCode.LUMEN_RECOMMENDATION_NOT_FOUND,
        LUMEN_ERROR_MESSAGES.RECOMMENDATION_NOT_FOUND,
      );
    }

    const now = new Date();
    recommendation.ensurePendingAndNotExpired(now);

    const trimmedEdited = dto.editedMessage?.trim();
    const finalSentMessage = trimmedEdited ? trimmedEdited : recommendation.initialDraftMessage;

    const connectionResult = await this._connectionsFacade.sendLumenConnectionRequest(
      userId,
      recommendation.candidateId,
      finalSentMessage ?? undefined,
    );

    recommendation.approveAndSend({
      finalSentMessage,
      resultingConnectionId: connectionResult.connectionId,
      isInstantMatch: connectionResult.isMatch,
      actedAt: now,
    });

    const updated = await this._recommendationRepository.update(recommendation);

    await this._activityLogRepository.create(
      new LumenActivityLog({
        userId,
        candidateId: recommendation.candidateId,
        eventType: LumenActivityEventType.APPROVED,
        metadata: {
          recommendationId: recommendation.id ?? recommendationId,
          connectionId: connectionResult.connectionId,
          isInstantMatch: connectionResult.isMatch,
          draftEdited: recommendation.draftEdited,
        },
      }),
    );

    return {
      recommendation: LumenRecommendationDtoMapper.toDto(updated),
      connectionId: connectionResult.connectionId,
      isMatch: connectionResult.isMatch,
    };
  }
}

@Injectable()
export class DiscardLumenRecommendationUseCase implements IDiscardLumenRecommendationUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
    @Inject(LUMEN_ACTIVITY_LOG_REPOSITORY)
    private readonly _activityLogRepository: ILumenActivityLogRepository,
  ) {}

  async execute(userId: string, recommendationId: string): Promise<DiscardLumenRecommendationResponseDto> {
    const recommendation = await this._recommendationRepository.findByIdAndUserId(recommendationId, userId);
    if (!recommendation) {
      throw new DomainException(
        ErrorCode.LUMEN_RECOMMENDATION_NOT_FOUND,
        LUMEN_ERROR_MESSAGES.RECOMMENDATION_NOT_FOUND,
      );
    }

    recommendation.discard(new Date());
    const updated = await this._recommendationRepository.update(recommendation);

    await this._activityLogRepository.create(
      new LumenActivityLog({
        userId,
        candidateId: recommendation.candidateId,
        eventType: LumenActivityEventType.DISCARDED,
        metadata: {
          recommendationId: recommendation.id ?? recommendationId,
        },
      }),
    );

    return {
      recommendation: LumenRecommendationDtoMapper.toDto(updated),
    };
  }
}
