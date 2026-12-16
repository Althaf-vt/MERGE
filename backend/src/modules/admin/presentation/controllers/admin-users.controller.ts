import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import {
  IManageUserStatusUseCase,
  MANAGE_USER_STATUS_USE_CASE,
} from '../../application/interfaces/manage-user-status.use-case.interface';
import {
  GET_ADMIN_USERS_USE_CASE,
  IGetAdminUsersUseCase,
} from '../../application/interfaces/get-admin-users.use-case.interface';
import {
  GET_ADMIN_USER_DETAILS_USE_CASE,
  IGetAdminUserDetailsUseCase,
} from '../../application/interfaces/get-admin-user-details.use-case.interface';
import { RequirePermissions } from '../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  BanUserDto,
  GetUsersQueryDto,
  SuspendUserDto,
  UnbanUserDto,
  UnSuspendUserDto,
} from '../../application/dtos/user-management.dto';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { AdminSessionGuard } from '../../infrastructure/security/guards/admin-session.guard';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import {
  FacadeUserDetailDto,
  FacadeUserDto,
} from '../../../users/application/interfaces/user-management-facade.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { AdminAuditAction } from '../../domain/enums/admin-audit.enums';
import { AuditUserModeration } from '../decorators/user-moderation-audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

@Controller(API_ENDPOINTS.ADMIN.USERS.BASE)
@UseGuards(JwtAuthGuard, AdminSessionGuard, AdminPermissionsGuard)
@UseInterceptors(AdminAuditInterceptor)
export class AdminUsersController {
  constructor(
    @Inject(MANAGE_USER_STATUS_USE_CASE) private readonly _manageUserStatusUseCase: IManageUserStatusUseCase,
    @Inject(GET_ADMIN_USERS_USE_CASE) private readonly _getUsersUseCase: IGetAdminUsersUseCase,
    @Inject(GET_ADMIN_USER_DETAILS_USE_CASE) private readonly _getUserDetailsUseCase: IGetAdminUserDetailsUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.USERS_VIEW)
  async listUsers(@Query() query: GetUsersQueryDto): Promise<ApiResponse<FacadeUserDto[]>> {
    const result = await this._getUsersUseCase.execute(query);

    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.USERS_FETCHED, result.data, {
      total: result.total,
      page: result.page,
      limit: result.limit,
    });
  }

  @Get(API_ENDPOINTS.ADMIN.USERS.BY_ID)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.USERS_VIEW)
  async getUserDetails(@Param('id') id: string): Promise<ApiResponse<FacadeUserDetailDto>> {
    const user = await this._getUserDetailsUseCase.execute(id);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.USER_DETAILS_FETCHED, user);
  }

  @Post(API_ENDPOINTS.ADMIN.USERS.SUSPEND)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.USERS_SUSPEND)
  @AuditUserModeration(AdminAuditAction.USER_SUSPENDED)
  async suspendUser(
    @Param('id') targetUserId: string,
    @Body() dto: SuspendUserDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<undefined>> {
    const adminId = req.user.userId;
    await this._manageUserStatusUseCase.suspendUser(adminId, targetUserId, dto.duration, dto.unit, dto.reason);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.USER_SUSPENDED);
  }

  @Post(API_ENDPOINTS.ADMIN.USERS.UNSUSPEND)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.USERS_SUSPEND)
  @AuditUserModeration(AdminAuditAction.USER_UNSUSPENDED)
  async unsuspendUser(
    @Param('id') targetUserId: string,
    @Body() dto: UnSuspendUserDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<undefined>> {
    const adminId = req.user.userId;
    await this._manageUserStatusUseCase.unsuspendUser(adminId, targetUserId, dto.reason);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.USER_UNSUSPENDED);
  }

  @Post(API_ENDPOINTS.ADMIN.USERS.BAN)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.USERS_BAN)
  @AuditUserModeration(AdminAuditAction.USER_BANNED)
  async banUser(
    @Param('id') targetUserId: string,
    @Body() dto: BanUserDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<undefined>> {
    const adminId = req.user.userId;
    await this._manageUserStatusUseCase.banUser(adminId, targetUserId, dto.reason);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.USER_BANNED);
  }

  @Post(API_ENDPOINTS.ADMIN.USERS.UNBAN)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.USERS_BAN)
  @AuditUserModeration(AdminAuditAction.USER_UNBANNED)
  async unbanUser(
    @Param('id') targetUserId: string,
    @Body() dto: UnbanUserDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<undefined>> {
    const adminId = req.user.userId;
    await this._manageUserStatusUseCase.unbanUser(adminId, targetUserId, dto.reason);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.USER_UNBANNED);
  }
}
