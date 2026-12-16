import { Controller, Get, HttpCode, HttpStatus, Inject, Param, Query, Req, UseGuards } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { RequirePermissions } from '../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { AdminSessionGuard } from '../../../admin/infrastructure/security/guards/admin-session.guard';
import { USER_ACTIVITY_PAGINATION_LIMITS } from '../../domain/constants/user-activity-inspector.constants';
import { UserActivityCategory } from '../../domain/enums/user-activity.enums';
import { GetUserActivityQueryDto, UserActivityResponseDto } from '../../application/dtos/user-activity-log.dto';
import {
  GET_USER_ACTIVITY_LOGS_USE_CASE,
  IGetUserActivityLogsUseCase,
} from '../../application/interfaces/get-user-activity-logs.use-case.interface';

@Controller(API_ENDPOINTS.ADMIN.USERS.BASE)
@UseGuards(JwtAuthGuard, AdminSessionGuard, AdminPermissionsGuard)
export class AdminUserActivityController {
  constructor(
    @Inject(GET_USER_ACTIVITY_LOGS_USE_CASE)
    private readonly _getUserActivityLogsUseCase: IGetUserActivityLogsUseCase,
  ) {}

  @Get(API_ENDPOINTS.ADMIN.USERS.ACTIVITY)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.USERS_VIEW)
  async getUserActivity(
    @Param('id') id: string,
    @Query() query: GetUserActivityQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<UserActivityResponseDto>> {
    const result = await this._getUserActivityLogsUseCase.execute({
      userId: id,
      page: query.page ?? USER_ACTIVITY_PAGINATION_LIMITS.MIN_PAGE,
      limit: query.limit ?? USER_ACTIVITY_PAGINATION_LIMITS.DEFAULT_LIMIT,
      category: query.category ?? UserActivityCategory.ALL,
      actorRole: req.user.role,
      actorPermissions: req.user.permissions ?? [],
    });

    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.USER_ACTIVITY_FETCHED, result, {
      total: result.total,
      page: result.page,
      limit: result.limit,
    });
  }
}
