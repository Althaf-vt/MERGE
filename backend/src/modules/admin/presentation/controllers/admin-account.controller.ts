import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { RequiredFile, UploadImage } from '../../../../shared/presentation/decorators/file-upload.decorator';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  AdminAccountProfileDto,
  AdminSessionItemDto,
  ChangeAdminPasswordDto,
  ToggleSupportAvailabilityDto,
  UpdateAdminProfileDto,
} from '../../application/dtos/admin-account.dto';
import {
  CHANGE_OWN_PASSWORD_USE_CASE,
  GET_OWN_ACCOUNT_USE_CASE,
  GET_OWN_SESSIONS_USE_CASE,
  IChangeOwnPasswordUseCase,
  IGetOwnAccountUseCase,
  IGetOwnSessionsUseCase,
  IRemoveAdminPhotoUseCase,
  IRevokeOtherOwnSessionsUseCase,
  IRevokeOwnSessionUseCase,
  IToggleSupportAvailabilityUseCase,
  IUpdateOwnProfileUseCase,
  IUploadAdminPhotoUseCase,
  REMOVE_ADMIN_PHOTO_USE_CASE,
  REVOKE_OTHER_OWN_SESSIONS_USE_CASE,
  REVOKE_OWN_SESSION_USE_CASE,
  TOGGLE_SUPPORT_AVAILABILITY_USE_CASE,
  UPDATE_OWN_PROFILE_USE_CASE,
  UPLOAD_ADMIN_PHOTO_USE_CASE,
} from '../../application/interfaces/admin-account.use-cases.interface';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../domain/enums/admin-audit.enums';
import { AdminSessionGuard } from '../../infrastructure/security/guards/admin-session.guard';
import { AuditLog } from '../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

@Controller(API_ENDPOINTS.ADMIN.ACCOUNT.BASE)
@UseGuards(JwtAuthGuard, AdminSessionGuard)
@UseInterceptors(AdminAuditInterceptor)
export class AdminAccountController {
  constructor(
    @Inject(GET_OWN_ACCOUNT_USE_CASE) private readonly _getOwnAccountUseCase: IGetOwnAccountUseCase,
    @Inject(UPDATE_OWN_PROFILE_USE_CASE) private readonly _updateOwnProfileUseCase: IUpdateOwnProfileUseCase,
    @Inject(UPLOAD_ADMIN_PHOTO_USE_CASE) private readonly _uploadAdminPhotoUseCase: IUploadAdminPhotoUseCase,
    @Inject(REMOVE_ADMIN_PHOTO_USE_CASE) private readonly _removeAdminPhotoUseCase: IRemoveAdminPhotoUseCase,
    @Inject(CHANGE_OWN_PASSWORD_USE_CASE) private readonly _changeOwnPasswordUseCase: IChangeOwnPasswordUseCase,
    @Inject(GET_OWN_SESSIONS_USE_CASE) private readonly _getOwnSessionsUseCase: IGetOwnSessionsUseCase,
    @Inject(REVOKE_OWN_SESSION_USE_CASE) private readonly _revokeOwnSessionUseCase: IRevokeOwnSessionUseCase,
    @Inject(REVOKE_OTHER_OWN_SESSIONS_USE_CASE)
    private readonly _revokeOtherOwnSessionsUseCase: IRevokeOtherOwnSessionsUseCase,
    @Inject(TOGGLE_SUPPORT_AVAILABILITY_USE_CASE)
    private readonly _toggleSupportAvailabilityUseCase: IToggleSupportAvailabilityUseCase,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async getOwnAccount(@Req() req: AuthenticatedRequest): Promise<ApiResponse<AdminAccountProfileDto>> {
    const result = await this._getOwnAccountUseCase.execute(req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.PROFILE_FETCHED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.ACCOUNT.PROFILE)
  @HttpCode(HttpStatus.OK)
  @AuditLog<AdminAccountProfileDto>({
    action: AdminAuditAction.ADMIN_PROFILE_UPDATED,
    resourceType: AdminAuditResourceType.ADMIN,
    extractResourceId: (req) => req.user.userId,
    extractDetails: (_req, res) => ({ fullName: res.data?.fullName }),
  })
  async updateOwnProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateAdminProfileDto,
  ): Promise<ApiResponse<AdminAccountProfileDto>> {
    const result = await this._updateOwnProfileUseCase.execute(req.user.userId, dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.PROFILE_UPDATED, result);
  }

  @Post(API_ENDPOINTS.ADMIN.ACCOUNT.PHOTO)
  @HttpCode(HttpStatus.OK)
  @UploadImage(ADMIN_POLICY.AVATAR_UPLOAD_FIELD, ADMIN_POLICY.AVATAR_MAX_BYTES)
  @AuditLog<AdminAccountProfileDto>({
    action: AdminAuditAction.ADMIN_PROFILE_UPDATED,
    resourceType: AdminAuditResourceType.ADMIN,
    extractResourceId: (req) => req.user.userId,
    extractDetails: () => ({ photoUpdated: true }),
  })
  async uploadOwnPhoto(
    @Req() req: AuthenticatedRequest,
    @RequiredFile() file: Express.Multer.File,
  ): Promise<ApiResponse<AdminAccountProfileDto>> {
    const result = await this._uploadAdminPhotoUseCase.execute(req.user.userId, file.buffer);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.PHOTO_UPLOADED, result);
  }

  @Delete(API_ENDPOINTS.ADMIN.ACCOUNT.PHOTO)
  @HttpCode(HttpStatus.OK)
  @AuditLog<AdminAccountProfileDto>({
    action: AdminAuditAction.ADMIN_PROFILE_UPDATED,
    resourceType: AdminAuditResourceType.ADMIN,
    extractResourceId: (req) => req.user.userId,
    extractDetails: () => ({ photoRemoved: true }),
  })
  async removeOwnPhoto(@Req() req: AuthenticatedRequest): Promise<ApiResponse<AdminAccountProfileDto>> {
    const result = await this._removeAdminPhotoUseCase.execute(req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.PHOTO_REMOVED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.ACCOUNT.PASSWORD)
  @HttpCode(HttpStatus.OK)
  @AuditLog({
    action: AdminAuditAction.ADMIN_PASSWORD_CHANGED,
    resourceType: AdminAuditResourceType.ADMIN,
    extractResourceId: (req) => req.user.userId,
    extractDetails: () => ({ selfServicePasswordChange: true }),
  })
  async changeOwnPassword(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ChangeAdminPasswordDto,
  ): Promise<ApiResponse<undefined>> {
    await this._changeOwnPasswordUseCase.execute(req.user.userId, req.user.sessionId, dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.PASSWORD_CHANGED);
  }

  @Get(API_ENDPOINTS.ADMIN.ACCOUNT.SESSIONS)
  @HttpCode(HttpStatus.OK)
  async getOwnSessions(@Req() req: AuthenticatedRequest): Promise<ApiResponse<AdminSessionItemDto[]>> {
    const result = await this._getOwnSessionsUseCase.execute(req.user.userId, req.user.sessionId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.SESSIONS_FETCHED, result);
  }

  @Delete(API_ENDPOINTS.ADMIN.ACCOUNT.SESSIONS_OTHER)
  @HttpCode(HttpStatus.OK)
  @AuditLog({
    action: AdminAuditAction.ADMIN_SESSION_REVOKED,
    resourceType: AdminAuditResourceType.ADMIN,
    extractResourceId: (req) => req.user.userId,
    extractDetails: () => ({ scope: ADMIN_POLICY.OTHER_SESSIONS_AUDIT_SCOPE }),
  })
  async revokeOtherOwnSessions(@Req() req: AuthenticatedRequest): Promise<ApiResponse<undefined>> {
    await this._revokeOtherOwnSessionsUseCase.execute(req.user.userId, req.user.sessionId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.OTHER_SESSIONS_REVOKED);
  }

  @Delete(API_ENDPOINTS.ADMIN.ACCOUNT.SESSION_BY_ID)
  @HttpCode(HttpStatus.OK)
  @AuditLog({
    action: AdminAuditAction.ADMIN_SESSION_REVOKED,
    resourceType: AdminAuditResourceType.ADMIN,
    extractResourceId: (req) => req.user.userId,
    extractDetails: (req) => ({ targetSessionId: req.params?.sessionId ?? null }),
  })
  async revokeOwnSession(
    @Req() req: AuthenticatedRequest,
    @Param('sessionId') sessionId: string,
  ): Promise<ApiResponse<undefined>> {
    await this._revokeOwnSessionUseCase.execute(req.user.userId, sessionId, req.user.sessionId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.SESSION_REVOKED);
  }

  @Patch(API_ENDPOINTS.ADMIN.ACCOUNT.SUPPORT_AVAILABILITY)
  @HttpCode(HttpStatus.OK)
  @AuditLog<AdminAccountProfileDto>({
    action: AdminAuditAction.ADMIN_SUPPORT_AVAILABILITY_UPDATED,
    resourceType: AdminAuditResourceType.ADMIN,
    extractResourceId: (req) => req.user.userId,
    extractDetails: (_req, res) => ({ isAvailableForSupport: res.data?.isAvailableForSupport }),
  })
  async toggleSupportAvailability(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ToggleSupportAvailabilityDto,
  ): Promise<ApiResponse<AdminAccountProfileDto>> {
    const result = await this._toggleSupportAvailabilityUseCase.execute(req.user.userId, dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.ACCOUNT.SUPPORT_AVAILABILITY_UPDATED, result);
  }
}
