import { Controller, Get, HttpCode, HttpStatus, Inject, Query } from '@nestjs/common';
import { AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { RequireRoles } from '../../../../shared/infrastructure/security/decorators/require-roles.decorator';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { UseAdminSessionAndRolesSecurity } from '../../../admin/presentation/contracts/admin-http-security.contract';
import { AdminDashboardFilterQueryDto } from '../../application/dtos/admin-dashboard-filter.dto';
import {
  AdminDashboardOverviewResponseDto,
  AdminRevenueMetricsResponseDto,
} from '../../application/dtos/admin-dashboard.dto';
import {
  GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE,
  GET_ADMIN_REVENUE_METRICS_USE_CASE,
  IGetAdminDashboardOverviewUseCase,
  IGetAdminRevenueMetricsUseCase,
} from '../../application/interfaces/admin-dashboard.use-cases.interface';

@Controller(API_ENDPOINTS.ADMIN.DASHBOARD.BASE)
@UseAdminSessionAndRolesSecurity()
export class AdminDashboardController {
  constructor(
    @Inject(GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE)
    private readonly _getAdminDashboardOverviewUseCase: IGetAdminDashboardOverviewUseCase,
    @Inject(GET_ADMIN_REVENUE_METRICS_USE_CASE)
    private readonly _getAdminRevenueMetricsUseCase: IGetAdminRevenueMetricsUseCase,
  ) {}

  @Get(API_ENDPOINTS.ADMIN.DASHBOARD.OVERVIEW)
  @HttpCode(HttpStatus.OK)
  async getOverview(
    @Query() filter: AdminDashboardFilterQueryDto,
  ): Promise<ApiResponse<AdminDashboardOverviewResponseDto>> {
    const overview = await this._getAdminDashboardOverviewUseCase.execute(filter);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.DASHBOARD.OVERVIEW_FETCHED, overview);
  }

  @Get(API_ENDPOINTS.ADMIN.DASHBOARD.REVENUE)
  @RequireRoles(AdminRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.OK)
  async getRevenueMetrics(
    @Query() filter: AdminDashboardFilterQueryDto,
  ): Promise<ApiResponse<AdminRevenueMetricsResponseDto>> {
    const metrics = await this._getAdminRevenueMetricsUseCase.execute(filter);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.DASHBOARD.REVENUE_FETCHED, metrics);
  }
}
