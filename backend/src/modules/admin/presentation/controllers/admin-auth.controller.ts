import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  ADMIN_LOGIN_USE_CASE,
  IAdminLoginUseCase,
} from '../../application/interfaces/admin-login.use-case.interface';
import {
  AdminLoginDto,
  AdminResponseDto,
} from '../../application/dtos/admin-login.dto';
import { Request, Response } from 'express';
import {
  ADMIN_FORGOT_PASSWORD_USE_CASE,
  ADMIN_RESET_PASSWORD_USE_CASE,
  ADMIN_VERIFY_RESET_OTP_USE_CASE,
  IAdminForgotPasswordUseCase,
  IAdminResetPasswordUseCase,
  IAdminVerifyResetOtpUseCase,
} from '../../application/interfaces/admin-forgot-password.use-case.interface';
import {
  AdminForgotPasswordDto,
  AdminResetPasswordDto,
  AdminVerifyResetOtpDto,
} from '../../application/dtos/admin-forgot-password.dto';
import {
  ADMIN_REFRESH_TOKEN_USE_CASE,
  IAdminRefreshTokenUseCase,
} from '../../application/interfaces/admin-refresh-token.use-case.interface';
import {
  ADMIN_LOGOUT_USE_CASE,
  IAdminLogoutUseCase,
} from '../../application/interfaces/admin-logout.use-case.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { SHARED_ERROR_MESSAGES } from '../../../../shared/domain/constants/shared-error-messages.constant';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  CookieUtil,
  COOKIE_NAMES,
} from '../../../../shared/presentation/utils/cookie.util';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  ClientInfo,
  ClientInfoData,
} from '../../../../shared/infrastructure/security/decorators/client-info.decorator';

@Controller(API_ENDPOINTS.ADMIN.AUTH.BASE)
export class AdminAuthController {
  constructor(
    @Inject(ADMIN_LOGIN_USE_CASE)
    private readonly _adminLoginUseCase: IAdminLoginUseCase,
    @Inject(ADMIN_FORGOT_PASSWORD_USE_CASE)
    private readonly _forgotPasswordUseCase: IAdminForgotPasswordUseCase,
    @Inject(ADMIN_RESET_PASSWORD_USE_CASE)
    private readonly _resetPasswordUseCase: IAdminResetPasswordUseCase,
    @Inject(ADMIN_VERIFY_RESET_OTP_USE_CASE)
    private readonly _adminVerifyResetOtpUseCase: IAdminVerifyResetOtpUseCase,
    @Inject(ADMIN_REFRESH_TOKEN_USE_CASE)
    private readonly _adminRefreshTokenUseCase: IAdminRefreshTokenUseCase,
    @Inject(ADMIN_LOGOUT_USE_CASE)
    private readonly _adminLogoutUseCase: IAdminLogoutUseCase,
  ) {}

  @Post(API_ENDPOINTS.ADMIN.AUTH.LOGIN)
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: AdminLoginDto,
    @ClientInfo() client: ClientInfoData,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiResponse<{ accessToken: string; admin: AdminResponseDto }>> {
    const result = await this._adminLoginUseCase.execute(
      dto,
      client.deviceInfo,
      client.ipAddress,
    );

    CookieUtil.setAuthCookie(
      res,
      COOKIE_NAMES.ADMIN_REFRESH_TOKEN,
      result.refreshToken,
    );

    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.LOGIN_SUCCESS, {
      accessToken: result.accessToken,
      admin: result.admin,
    });
  }

  @Post(API_ENDPOINTS.ADMIN.AUTH.REFRESH)
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiResponse<{ accessToken: string; admin: AdminResponseDto }>> {
    const refreshToken = CookieUtil.getAuthCookie(
      req,
      COOKIE_NAMES.ADMIN_REFRESH_TOKEN,
    );

    if (!refreshToken) {
      throw new DomainException(
        ErrorCode.UNAUTHORIZED,
        SHARED_ERROR_MESSAGES.REFRESH_TOKEN_MISSING,
      );
    }

    const result = await this._adminRefreshTokenUseCase.execute(refreshToken);

    CookieUtil.setAuthCookie(
      res,
      COOKIE_NAMES.ADMIN_REFRESH_TOKEN,
      result.refreshToken,
    );

    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.TOKEN_REFRESHED, {
      accessToken: result.accessToken,
      admin: result.admin,
    });
  }

  @Post(API_ENDPOINTS.ADMIN.AUTH.FORGOT_PASSWORD)
  @HttpCode(HttpStatus.OK)
  async forgotPassword(
    @Body() dto: AdminForgotPasswordDto,
  ): Promise<ApiResponse<undefined>> {
    await this._forgotPasswordUseCase.execute(dto);
    return ApiResponseHelper.success(
      RESPONSE_MESSAGES.AUTH.PASSWORD_RESET_OTP_SENT,
    );
  }

  @Post(API_ENDPOINTS.ADMIN.AUTH.VERIFY_RESET_OTP)
  @HttpCode(HttpStatus.OK)
  async verifyResetOtp(
    @Body() dto: AdminVerifyResetOtpDto,
  ): Promise<ApiResponse<undefined>> {
    await this._adminVerifyResetOtpUseCase.execute(dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.OTP_VERIFIED);
  }

  @Post(API_ENDPOINTS.ADMIN.AUTH.RESET_PASSWORD)
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @Body() dto: AdminResetPasswordDto,
  ): Promise<ApiResponse<undefined>> {
    await this._resetPasswordUseCase.execute(dto);
    return ApiResponseHelper.success(
      RESPONSE_MESSAGES.AUTH.PASSWORD_RESET_SUCCESS,
    );
  }

  @Post(API_ENDPOINTS.ADMIN.AUTH.LOGOUT)
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiResponse<undefined>> {
    const refreshToken = CookieUtil.getAuthCookie(
      req,
      COOKIE_NAMES.ADMIN_REFRESH_TOKEN,
    );

    await this._adminLogoutUseCase.execute(refreshToken);

    CookieUtil.clearAuthCookie(res, COOKIE_NAMES.ADMIN_REFRESH_TOKEN);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.LOGOUT_SUCCESS);
  }
}
