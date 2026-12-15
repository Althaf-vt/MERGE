import {
  ApproveLumenRecommendationDto,
  GetUserLumenFeedQueryDto,
  ToggleUserLumenDto,
} from '../dtos/lumen-user-requests.dto';
import {
  ApproveLumenRecommendationResponseDto,
  DiscardLumenRecommendationResponseDto,
  ToggleUserLumenResponseDto,
  UserLumenFeedResponseDto,
  UserLumenRecommendationDetailResponseDto,
} from '../dtos/lumen-user-responses.dto';

export const TOGGLE_USER_LUMEN_USE_CASE = 'TOGGLE_USER_LUMEN_USE_CASE';
export interface IToggleUserLumenUseCase {
  execute(userId: string, dto: ToggleUserLumenDto): Promise<ToggleUserLumenResponseDto>;
}

export const GET_USER_LUMEN_FEED_USE_CASE = 'GET_USER_LUMEN_FEED_USE_CASE';
export interface IGetUserLumenFeedUseCase {
  execute(userId: string, query: GetUserLumenFeedQueryDto): Promise<UserLumenFeedResponseDto>;
}

export const GET_USER_LUMEN_DETAIL_USE_CASE = 'GET_USER_LUMEN_DETAIL_USE_CASE';
export interface IGetUserLumenDetailUseCase {
  execute(userId: string, recommendationId: string): Promise<UserLumenRecommendationDetailResponseDto>;
}

export const APPROVE_LUMEN_RECOMMENDATION_USE_CASE = 'APPROVE_LUMEN_RECOMMENDATION_USE_CASE';
export interface IApproveLumenRecommendationUseCase {
  execute(
    userId: string,
    recommendationId: string,
    dto: ApproveLumenRecommendationDto,
  ): Promise<ApproveLumenRecommendationResponseDto>;
}

export const DISCARD_LUMEN_RECOMMENDATION_USE_CASE = 'DISCARD_LUMEN_RECOMMENDATION_USE_CASE';
export interface IDiscardLumenRecommendationUseCase {
  execute(userId: string, recommendationId: string): Promise<DiscardLumenRecommendationResponseDto>;
}
