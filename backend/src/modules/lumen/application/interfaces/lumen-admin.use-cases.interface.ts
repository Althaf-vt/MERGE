import {
  AdminLumenActivityResponseDto,
  AdminLumenAnalyticsResponseDto,
  AdminLumenRecommendationsResponseDto,
  AdminTriggerLumenResponseDto,
  GetAdminLumenActivityQueryDto,
  GetAdminLumenRecommendationsQueryDto,
} from '../dtos/lumen-admin.dto';

export const GET_ADMIN_LUMEN_RECOMMENDATIONS_USE_CASE = 'GET_ADMIN_LUMEN_RECOMMENDATIONS_USE_CASE';
export interface IGetAdminLumenRecommendationsUseCase {
  execute(query: GetAdminLumenRecommendationsQueryDto): Promise<AdminLumenRecommendationsResponseDto>;
}

export const GET_ADMIN_LUMEN_ACTIVITY_USE_CASE = 'GET_ADMIN_LUMEN_ACTIVITY_USE_CASE';
export interface IGetAdminLumenActivityUseCase {
  execute(query: GetAdminLumenActivityQueryDto): Promise<AdminLumenActivityResponseDto>;
}

export const GET_ADMIN_LUMEN_ANALYTICS_USE_CASE = 'GET_ADMIN_LUMEN_ANALYTICS_USE_CASE';
export interface IGetAdminLumenAnalyticsUseCase {
  execute(): Promise<AdminLumenAnalyticsResponseDto>;
}

export const TRIGGER_ADMIN_LUMEN_FOR_USER_USE_CASE = 'TRIGGER_ADMIN_LUMEN_FOR_USER_USE_CASE';
export interface ITriggerAdminLumenForUserUseCase {
  execute(userId: string): Promise<AdminTriggerLumenResponseDto>;
}
