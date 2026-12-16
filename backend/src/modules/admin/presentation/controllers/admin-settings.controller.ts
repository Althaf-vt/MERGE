import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { RequirePermissions } from '../../../../shared/infrastructure/security/decorators/require-permissions.decorator';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { AdminSystemSettingsResponseDto } from '../../../system-settings/application/dtos/system-settings-response.dto';
import {
  UpdateAiFeaturesSettingsDto,
  UpdateModerationSettingsDto,
} from '../../../system-settings/application/dtos/update-ai-moderation-settings.dto';
import {
  UpdateAuthSettingsDto,
  UpdateMonetizationSettingsDto,
} from '../../../system-settings/application/dtos/update-auth-monetization-settings.dto';
import { UpdateGeneralSettingsDto } from '../../../system-settings/application/dtos/update-general-settings.dto';
import {
  UpdateNotificationSettingsDto,
  UpdateSupportSettingsDto,
} from '../../../system-settings/application/dtos/update-support-notifications-settings.dto';
import {
  ISystemSettingsAdminFacade,
  SYSTEM_SETTINGS_ADMIN_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-admin-facade.interface';
import { AdminSessionGuard } from '../../infrastructure/security/guards/admin-session.guard';
import { ADMIN_SETTINGS_AUDIT_SECTION } from '../../domain/constants/admin-audit.constants';
import { AuditSettingsUpdate } from '../decorators/settings-audit-log.decorator';
import { AdminAuditInterceptor } from '../interceptors/admin-audit.interceptor';

@Controller(API_ENDPOINTS.ADMIN.SETTINGS.BASE)
@UseGuards(JwtAuthGuard, AdminSessionGuard, AdminPermissionsGuard)
@UseInterceptors(AdminAuditInterceptor)
export class AdminSettingsController {
  constructor(
    @Inject(SYSTEM_SETTINGS_ADMIN_FACADE)
    private readonly _systemSettingsAdminFacade: ISystemSettingsAdminFacade,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_VIEW)
  async getSettings(): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.getAdminSettings();
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.FETCHED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.SETTINGS.GENERAL)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_EDIT)
  @AuditSettingsUpdate(ADMIN_SETTINGS_AUDIT_SECTION.GENERAL)
  async updateGeneral(
    @Body() dto: UpdateGeneralSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.updateGeneral(dto, req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.GENERAL_UPDATED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.SETTINGS.AUTHENTICATION)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_EDIT)
  @AuditSettingsUpdate(ADMIN_SETTINGS_AUDIT_SECTION.AUTHENTICATION)
  async updateAuthentication(
    @Body() dto: UpdateAuthSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.updateAuthentication(dto, req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.AUTHENTICATION_UPDATED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.SETTINGS.MONETIZATION)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_EDIT)
  @AuditSettingsUpdate(ADMIN_SETTINGS_AUDIT_SECTION.MONETIZATION)
  async updateMonetization(
    @Body() dto: UpdateMonetizationSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.updateMonetization(dto, req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.MONETIZATION_UPDATED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.SETTINGS.AI_FEATURES)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_EDIT)
  @AuditSettingsUpdate(ADMIN_SETTINGS_AUDIT_SECTION.AI_FEATURES)
  async updateAiFeatures(
    @Body() dto: UpdateAiFeaturesSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.updateAiFeatures(dto, req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.AI_FEATURES_UPDATED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.SETTINGS.MODERATION)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_EDIT)
  @AuditSettingsUpdate(ADMIN_SETTINGS_AUDIT_SECTION.MODERATION)
  async updateModeration(
    @Body() dto: UpdateModerationSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.updateModeration(dto, req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.MODERATION_UPDATED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.SETTINGS.SUPPORT)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_EDIT)
  @AuditSettingsUpdate(ADMIN_SETTINGS_AUDIT_SECTION.SUPPORT)
  async updateSupport(
    @Body() dto: UpdateSupportSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.updateSupport(dto, req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.SUPPORT_UPDATED, result);
  }

  @Patch(API_ENDPOINTS.ADMIN.SETTINGS.NOTIFICATIONS)
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(AdminPermission.SETTINGS_EDIT)
  @AuditSettingsUpdate(ADMIN_SETTINGS_AUDIT_SECTION.NOTIFICATIONS)
  async updateNotifications(
    @Body() dto: UpdateNotificationSettingsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<AdminSystemSettingsResponseDto>> {
    const result = await this._systemSettingsAdminFacade.updateNotifications(dto, req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.NOTIFICATIONS_UPDATED, result);
  }
}
