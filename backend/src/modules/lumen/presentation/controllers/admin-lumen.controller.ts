import { Controller, Get, HttpCode, HttpStatus, Inject, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { RequirePermissions } from '../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  AdminLumenActivityResponseDto,
  AdminLumenAnalyticsResponseDto,
  AdminLumenRecommendationsResponseDto,
  AdminTriggerLumenResponseDto,
  GetAdminLumenActivityQueryDto,
  GetAdminLumenRecommendationsQueryDto,
} from '../../application/dtos/lumen-admin.dto';
import {
  GET_ADMIN_LUMEN_ACTIVITY_USE_CASE,
  GET_ADMIN_LUMEN_ANALYTICS_USE_CASE,
  GET_ADMIN_LUMEN_RECOMMENDATIONS_USE_CASE,
  IGetAdminLumenActivityUseCase,
  IGetAdminLumenAnalyticsUseCase,
  IGetAdminLumenRecommendationsUseCase,
  ITriggerAdminLumenForUserUseCase,
  TRIGGER_ADMIN_LUMEN_FOR_USER_USE_CASE,
} from '../../application/interfaces/lumen-admin.use-cases.interface';
import {
  AuditLumenManualTrigger,
  UseAdminLumenAudit,
} from '../../../admin/presentation/contracts/admin-lumen-http.contract';

@Controller(API_ENDPOINTS.ADMIN.LUMEN.BASE)
@UseGuards(JwtAuthGuard, AdminPermissionsGuard)
@RequirePermissions(AdminPermission.LUMEN_MANAGE)
@UseAdminLumenAudit()
export class AdminLumenController {
  constructor(
    @Inject(GET_ADMIN_LUMEN_RECOMMENDATIONS_USE_CASE)
    private readonly _getAdminRecommendationsUseCase: IGetAdminLumenRecommendationsUseCase,
    @Inject(GET_ADMIN_LUMEN_ACTIVITY_USE_CASE)
    private readonly _getAdminActivityUseCase: IGetAdminLumenActivityUseCase,
    @Inject(GET_ADMIN_LUMEN_ANALYTICS_USE_CASE)
    private readonly _getAdminAnalyticsUseCase: IGetAdminLumenAnalyticsUseCase,
    @Inject(TRIGGER_ADMIN_LUMEN_FOR_USER_USE_CASE)
    private readonly _triggerAdminLumenForUserUseCase: ITriggerAdminLumenForUserUseCase,
  ) {}

  @Get(API_ENDPOINTS.ADMIN.LUMEN.RECOMMENDATIONS)
  public async getRecommendations(
    @Query() query: GetAdminLumenRecommendationsQueryDto,
  ): Promise<ApiResponse<AdminLumenRecommendationsResponseDto>> {
    const result = await this._getAdminRecommendationsUseCase.execute(query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.LUMEN.RECOMMENDATIONS_FETCHED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.LUMEN.ACTIVITY)
  public async getActivity(
    @Query() query: GetAdminLumenActivityQueryDto,
  ): Promise<ApiResponse<AdminLumenActivityResponseDto>> {
    const result = await this._getAdminActivityUseCase.execute(query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.LUMEN.ACTIVITY_FETCHED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.LUMEN.ANALYTICS)
  public async getAnalytics(): Promise<ApiResponse<AdminLumenAnalyticsResponseDto>> {
    const result = await this._getAdminAnalyticsUseCase.execute();
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.LUMEN.ANALYTICS_FETCHED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.LUMEN.TRIGGER_USER)
  @HttpCode(HttpStatus.OK)
  @AuditLumenManualTrigger()
  public async triggerForUser(@Param('userId') userId: string): Promise<ApiResponse<AdminTriggerLumenResponseDto>> {
    const result = await this._triggerAdminLumenForUserUseCase.execute(userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.LUMEN.TRIGGERED, result);
  }
}
