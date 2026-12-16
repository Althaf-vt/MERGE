import { Inject, Injectable } from '@nestjs/common';
import { IGetRecommendationsUseCase } from '../interfaces/get-recommendations.use-case.interface';
import { DISCOVERY_REPOSITORY, IDiscoveryRepository } from '../../domain/interfaces/discovery-repository.interface';
import {
  DISCOVERY_PASS_REPOSITORY,
  IDiscoveryPassRepository,
} from '../../domain/interfaces/discovery-pass-repository.interface';
import { GetRecommendationsQueryDto, PaginatedRecommendationsDto } from '../dtos/discovery.dto';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';
import { IMediaFacade, MEDIA_FACADE } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import {
  CONNECTIONS_FACADE,
  IConnectionsFacade,
} from '../../../connections/application/interfaces/connections-facade.interface';
import {
  BILLING_SUBSCRIPTION_FACADE,
  IBillingSubscriptionFacade,
} from '../../../billing/application/interfaces/billing-facades.interface';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { DISCOVERY_CONSTANTS } from '../../domain/constants/discovery.constants';
import { DISCOVERY_ERROR_MESSAGES } from '../../domain/constants/discovery-error-messages.constant';
import { DiscoveryPreferencePolicy } from '../../domain/utils/discovery-preference-policy.util';
import { DiscoveryRecommendationMapper } from '../mappers/discovery-recommendation.mapper';

@Injectable()
export class GetRecommendationsUseCase implements IGetRecommendationsUseCase {
  constructor(
    @Inject(DISCOVERY_REPOSITORY) private readonly _repository: IDiscoveryRepository,
    @Inject(DISCOVERY_PASS_REPOSITORY) private readonly _passRepository: IDiscoveryPassRepository,
    @Inject(MEDIA_FACADE) private readonly _userMediaFacade: IMediaFacade,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(CONNECTIONS_FACADE) private readonly _connectionsFacade: IConnectionsFacade,
    @Inject(BILLING_SUBSCRIPTION_FACADE) private readonly _billingSubscriptionFacade: IBillingSubscriptionFacade,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  async execute(userId: string, query: GetRecommendationsQueryDto): Promise<PaginatedRecommendationsDto> {
    const [authPolicy, isViewerEligible] = await Promise.all([
      this._authSettingsFacade.getAuthPolicy(),
      this._publicProfileFacade.isProfileEligible(userId),
    ]);
    if (!isViewerEligible) {
      throw new DomainException(ErrorCode.FORBIDDEN, DISCOVERY_ERROR_MESSAGES.VIEWER_PROFILE_INELIGIBLE);
    }

    if (DiscoveryPreferencePolicy.hasAdvancedFilterOverrides(query)) {
      const hasEntitlement = await this._billingSubscriptionFacade.hasEntitlement(
        userId,
        SubscriptionEntitlement.ADVANCED_DISCOVERY_FILTERS,
      );
      if (!hasEntitlement) {
        throw new DomainException(ErrorCode.FORBIDDEN, DISCOVERY_ERROR_MESSAGES.ADVANCED_FILTERS_SUBSCRIPTION_REQUIRED);
      }
    }

    const [userContext, interactedIds, passedUserIds, blockedUserIds] = await Promise.all([
      this._repository.getUserSearchContext(userId),
      this._connectionsFacade.getInteractedUserIds(userId),
      this._passRepository.getPassedUserIds(userId),
      this._publicProfileFacade.getBlockedUserIds(userId),
    ]);

    const page = query.page ?? DISCOVERY_CONSTANTS.DEFAULT_PAGE;
    const limit = query.limit ?? DISCOVERY_CONSTANTS.DEFAULT_LIMIT;

    if (
      !userContext?.personalityVector ||
      userContext.personalityVector.length !== DISCOVERY_CONSTANTS.PERSONALITY_VECTOR_DIMENSIONS
    ) {
      if (!authPolicy.requireProfileCompletion) {
        return DiscoveryRecommendationMapper.toEmptyPaginatedResponseDto(page, limit);
      }
      throw new DomainException(ErrorCode.VALIDATION_FAILED, DISCOVERY_ERROR_MESSAGES.INVALID_PERSONALITY_VECTOR);
    }

    const hasSessionExcludeCursor = Boolean(query.excludeIds && query.excludeIds.length > 0);
    const skip = hasSessionExcludeCursor ? 0 : (page - 1) * limit;

    const criteria = DiscoveryPreferencePolicy.buildCriteria(query, userContext.preference);

    // Exclude current user, interacted profiles, active passes, blocked pairs, and session cursor IDs
    const excludedIds = Array.from(
      new Set([userId, ...interactedIds, ...passedUserIds, ...blockedUserIds, ...(query.excludeIds ?? [])]),
    );

    const hasViewerCoordinates = Boolean(
      userContext.location?.coordinates && userContext.location.coordinates.length === 2,
    );
    const poolLimit = hasViewerCoordinates
      ? Math.min(
          Math.max((skip + limit) * DISCOVERY_CONSTANTS.RANKING_POOL_MULTIPLIER, limit + 1),
          DISCOVERY_CONSTANTS.MAX_RANKING_POOL_LIMIT,
        )
      : limit + 1;

    const rawCandidates = await this._repository.findVectorMatches({
      userContext,
      isGlobal: criteria.isGlobal,
      excludedIds,
      limit: poolLimit,
      skip: hasViewerCoordinates ? 0 : skip,
      filters: criteria,
      requireCompletedProfile: authPolicy.requireProfileCompletion,
      fetchExtraForHasMore: !hasViewerCoordinates,
    });

    let orderedCandidates = rawCandidates;
    let sliceStart = 0;

    if (hasViewerCoordinates) {
      const distanceScaleKm = criteria.isGlobal
        ? DISCOVERY_CONSTANTS.GLOBAL_RANKING_MAX_DISTANCE_KM
        : (criteria.radiusKm ?? DISCOVERY_CONSTANTS.LOCAL_SEARCH_RADIUS_KM);
      orderedCandidates = DiscoveryPreferencePolicy.rankCandidatesByProximityAndSimilarity(
        rawCandidates,
        userContext.location,
        distanceScaleKm,
      );
      sliceStart = skip;
    }

    const pagedSlice = orderedCandidates.slice(sliceStart, sliceStart + limit + 1);
    const hasMore = pagedSlice.length > limit;
    const candidates = hasMore ? pagedSlice.slice(0, limit) : pagedSlice;

    return DiscoveryRecommendationMapper.toPaginatedResponseDto(
      candidates,
      page,
      limit,
      hasMore,
      userContext,
      this._userMediaFacade,
    );
  }
}
