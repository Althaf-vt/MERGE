import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  BILLING_SUBSCRIPTION_FACADE,
  IBillingSubscriptionFacade,
} from '../../../billing/application/interfaces/billing-facades.interface';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { IMediaFacade, MEDIA_FACADE } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
  PublicProfileSummaryDto,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { IUserLumenFacade, USER_LUMEN_FACADE } from '../../../users/application/interfaces/user-lumen-facade.interface';
import { LUMEN_ERROR_MESSAGES } from '../../domain/constants/lumen-error-messages.constant';
import { LUMEN_PAGINATION_DEFAULTS } from '../../domain/constants/lumen.constants';
import {
  ILumenRecommendationRepository,
  LUMEN_RECOMMENDATION_REPOSITORY,
} from '../../domain/interfaces/lumen-recommendation-repository.interface';
import { GetUserLumenFeedQueryDto } from '../dtos/lumen-user-requests.dto';
import { UserLumenFeedResponseDto, UserLumenRecommendationDetailResponseDto } from '../dtos/lumen-user-responses.dto';
import { IGetUserLumenDetailUseCase, IGetUserLumenFeedUseCase } from '../interfaces/lumen-user.use-cases.interface';
import { LumenRecommendationDtoMapper } from '../mappers/lumen-recommendation-dto.mapper';

@Injectable()
export class GetUserLumenFeedUseCase implements IGetUserLumenFeedUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
    @Inject(USER_LUMEN_FACADE) private readonly _userLumenFacade: IUserLumenFacade,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _systemSettingsFacade: ISystemSettingsFacade,
    @Inject(BILLING_SUBSCRIPTION_FACADE) private readonly _billingFacade: IBillingSubscriptionFacade,
  ) {}

  async execute(userId: string, query: GetUserLumenFeedQueryDto): Promise<UserLumenFeedResponseDto> {
    const page = query.page ?? LUMEN_PAGINATION_DEFAULTS.DEFAULT_PAGE;
    const limit = query.limit ?? LUMEN_PAGINATION_DEFAULTS.DEFAULT_LIMIT;

    const [paginated, schedule, aiPolicy, hasHighQuota, pendingCount] = await Promise.all([
      this._recommendationRepository.findPaginatedForUser({
        userId,
        status: query.status,
        page,
        limit,
      }),
      this._userLumenFacade.getUserLumenSchedule(userId),
      this._systemSettingsFacade.getAiFeaturesPolicy(),
      this._billingFacade.hasEntitlement(userId, SubscriptionEntitlement.LUMEN_HIGH_QUOTA),
      this._recommendationRepository.countPendingForUser(userId),
    ]);

    const dailyQuota = hasHighQuota ? aiPolicy.lumenPremiumDailyQuota : aiPolicy.lumenFreeDailyQuota;
    const generatedToday = schedule?.lumenRecommendationGeneratedToday ?? 0;
    const remainingToday = Math.max(0, dailyQuota - generatedToday);

    return LumenRecommendationDtoMapper.toUserFeedResponseDto(paginated, {
      lumenEnabled: schedule?.lumenEnabled ?? false,
      dailyQuota,
      generatedToday,
      remainingToday,
      pendingCount,
      maxPendingBacklog: aiPolicy.lumenMaxPendingBacklog,
    });
  }
}

@Injectable()
export class GetUserLumenDetailUseCase implements IGetUserLumenDetailUseCase {
  constructor(
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY)
    private readonly _recommendationRepository: ILumenRecommendationRepository,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(MEDIA_FACADE) private readonly _mediaFacade: IMediaFacade,
  ) {}

  async execute(userId: string, recommendationId: string): Promise<UserLumenRecommendationDetailResponseDto> {
    const recommendation = await this._recommendationRepository.findByIdAndUserId(recommendationId, userId);
    if (!recommendation) {
      throw new DomainException(
        ErrorCode.LUMEN_RECOMMENDATION_NOT_FOUND,
        LUMEN_ERROR_MESSAGES.RECOMMENDATION_NOT_FOUND,
      );
    }

    const profilesMap = await this._publicProfileFacade.getPublicProfiles([recommendation.candidateId]);
    const rawCandidate = profilesMap.get(recommendation.candidateId) ?? null;

    let candidate: PublicProfileSummaryDto | null = rawCandidate;
    if (rawCandidate?.profilePhotoUrl) {
      const signedPhotoUrl = await this._mediaFacade.getPresignedMediaUrl(rawCandidate.profilePhotoUrl);
      candidate = {
        ...rawCandidate,
        profilePhotoUrl: signedPhotoUrl,
      };
    }

    return {
      recommendation: LumenRecommendationDtoMapper.toDto(recommendation),
      candidate,
    };
  }
}
