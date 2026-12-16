import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { RegisterUserDto } from '../../application/dtos/register-user.dto';
import { VerifyOtpDto } from '../../application/dtos/verify-otp.dto';
import { LoginUserDto } from '../../application/dtos/login-user.dto';
import type { Request, Response } from 'express';
import { ResendOtpDto } from '../../application/dtos/resend-otp.dto';
import { IResendOtpUseCase, RESEND_OTP_USE_CASE } from '../../application/interfaces/resend-otp.use-case.interface';
import {
  FORGOT_PASSWORD_USE_CASE,
  IForgotPasswordUseCase,
  IResetPasswordUseCase,
  RESET_PASSWORD_USE_CASE,
} from '../../application/interfaces/forgot-password.use-case.interface';
import { ForgotPasswordDto, ResetPasswordDto } from '../../application/dtos/forgot-password.dto';
import { GoogleLoginDto } from '../../application/dtos/google-login.dto';
import {
  GOOGLE_LOGIN_USE_CASE,
  IGoogleLoginUseCase,
} from '../../application/interfaces/google-login.use-case.interface';
import {
  IRegisterUserUseCase,
  REGISTER_USER_USE_CASE,
} from '../../application/interfaces/register-user.use-case.interface';
import { IVerifyOtpUseCase, VERIFY_OTP_USE_CASE } from '../../application/interfaces/verify-otp.use-case.interface';
import { ILoginUserUseCase, LOGIN_USER_USE_CASE } from '../../application/interfaces/login-user.use-case.interface';
import {
  IRefreshTokenUseCase,
  REFRESH_TOKEN_USE_CASE,
} from '../../application/interfaces/refresh-token.use-case.interface';
import { ILogoutUseCase, LOGOUT_USE_CASE } from '../../application/interfaces/logout.use-case.interface';
import {
  ClientInfo,
  ClientInfoData,
} from '../../../../shared/infrastructure/security/decorators/client-info.decorator';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { UserResponseDto } from '../../application/dtos/user-response.dto';
import { CookieUtil, COOKIE_NAMES } from '../../../../shared/presentation/utils/cookie.util';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { USER_POLICY } from '../../domain/constants/user.constants';

@Controller(API_ENDPOINTS.AUTH.BASE)
export class AuthController {
  constructor(
    @Inject(REGISTER_USER_USE_CASE) private readonly _registerUserUseCase: IRegisterUserUseCase,
    @Inject(VERIFY_OTP_USE_CASE) private readonly _verifyOtpUseCase: IVerifyOtpUseCase,
    @Inject(LOGIN_USER_USE_CASE) private readonly _loginUserUseCase: ILoginUserUseCase,
    @Inject(REFRESH_TOKEN_USE_CASE) private readonly _refreshTokenUseCase: IRefreshTokenUseCase,
    @Inject(LOGOUT_USE_CASE) private readonly _logoutUseCase: ILogoutUseCase,
    @Inject(RESEND_OTP_USE_CASE) private readonly _resendOtpUseCase: IResendOtpUseCase,
    @Inject(FORGOT_PASSWORD_USE_CASE) private readonly _forgotPasswordUseCase: IForgotPasswordUseCase,
    @Inject(RESET_PASSWORD_USE_CASE) private readonly _resetPasswordUseCase: IResetPasswordUseCase,
    @Inject(GOOGLE_LOGIN_USE_CASE) private readonly _googleLoginUseCase: IGoogleLoginUseCase,
  ) {}

  @Post(API_ENDPOINTS.AUTH.REGISTER)
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() dto: RegisterUserDto,
    @ClientInfo() client: ClientInfoData,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiResponse<{ accessToken: string; user: UserResponseDto } | undefined>> {
    const result = await this._registerUserUseCase.execute(dto, client.deviceInfo, client.ipAddress);

    if (!result.requiresVerification) {
      CookieUtil.setAuthCookie(res, COOKIE_NAMES.USER_REFRESH_TOKEN, result.refreshToken, {
        maxAge: result.sessionTtlSeconds * USER_POLICY.MILLISECONDS_PER_SECOND,
      });

      return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.REGISTER_AUTHENTICATED_SUCCESS, {
        accessToken: result.accessToken,
        user: result.user,
      });
    }

    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.REGISTER_SUCCESS);
  }

  @Post(API_ENDPOINTS.AUTH.VERIFY_OTP)
  @HttpCode(HttpStatus.OK)
  async verifyOtp(@Body() dto: VerifyOtpDto): Promise<ApiResponse<UserResponseDto>> {
    const user = await this._verifyOtpUseCase.execute(dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.EMAIL_VERIFIED, user);
  }

  @Post(API_ENDPOINTS.AUTH.RESEND_OTP)
  @HttpCode(HttpStatus.OK)
  async resendOtp(@Body() dto: ResendOtpDto): Promise<ApiResponse<undefined>> {
    await this._resendOtpUseCase.execute(dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.OTP_RESENT);
  }

  @Post(API_ENDPOINTS.AUTH.LOGIN)
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginUserDto,
    @ClientInfo() client: ClientInfoData,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiResponse<{ accessToken: string; user: UserResponseDto }>> {
    const result = await this._loginUserUseCase.execute(dto, client.deviceInfo, client.ipAddress);

    CookieUtil.setAuthCookie(res, COOKIE_NAMES.USER_REFRESH_TOKEN, result.refreshToken, {
      maxAge: result.sessionTtlSeconds * USER_POLICY.MILLISECONDS_PER_SECOND,
    });

    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.LOGIN_SUCCESS, {
      accessToken: result.accessToken,
      user: result.user,
    });
  }

  @Post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD)
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<ApiResponse<undefined>> {
    await this._forgotPasswordUseCase.execute(dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.PASSWORD_RESET_OTP_SENT);
  }

  @Post(API_ENDPOINTS.AUTH.RESET_PASSWORD)
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<ApiResponse<undefined>> {
    await this._resetPasswordUseCase.execute(dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.PASSWORD_RESET_SUCCESS);
  }

  @Post(API_ENDPOINTS.AUTH.GOOGLE)
  @HttpCode(HttpStatus.OK)
  async googleLogin(
    @Body() dto: GoogleLoginDto,
    @ClientInfo() client: ClientInfoData,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiResponse<{ accessToken: string; user: UserResponseDto }>> {
    const result = await this._googleLoginUseCase.execute(dto, client.deviceInfo, client.ipAddress);

    CookieUtil.setAuthCookie(res, COOKIE_NAMES.USER_REFRESH_TOKEN, result.refreshToken, {
      sameSite: 'lax',
      maxAge: result.sessionTtlSeconds * USER_POLICY.MILLISECONDS_PER_SECOND,
    });

    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.LOGIN_SUCCESS, {
      accessToken: result.accessToken,
      user: result.user,
    });
  }

  @Post(API_ENDPOINTS.AUTH.REFRESH)
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ApiResponse<{ accessToken: string; user: UserResponseDto }>> {
    const cookies = req.cookies as Record<string, string | undefined>;
    const refreshToken = cookies?.[COOKIE_NAMES.USER_REFRESH_TOKEN];
    if (!refreshToken) throw new UnauthorizedException('No refresh token found');

    const result = await this._refreshTokenUseCase.execute({ refreshToken });
    CookieUtil.setAuthCookie(res, COOKIE_NAMES.USER_REFRESH_TOKEN, result.refreshToken, {
      maxAge: result.sessionTtlSeconds * USER_POLICY.MILLISECONDS_PER_SECOND,
    });

    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.TOKEN_REFRESHED, {
      accessToken: result.accessToken,
      user: result.user,
    });
  }

  @Post(API_ENDPOINTS.AUTH.LOGOUT)
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<ApiResponse<undefined>> {
    const cookies = req.cookies as Record<string, string | undefined>;
    const refreshToken = cookies?.[COOKIE_NAMES.USER_REFRESH_TOKEN];
    await this._logoutUseCase.execute(refreshToken);
    CookieUtil.clearAuthCookie(res, COOKIE_NAMES.USER_REFRESH_TOKEN);
    if (req.cookies?.refreshToken) {
      // Scrub legacy generic 'refreshToken' cookie if still present on Path=/
      CookieUtil.clearAuthCookie(res, 'refreshToken');
    }

    return ApiResponseHelper.success(RESPONSE_MESSAGES.AUTH.LOGOUT_SUCCESS);
  }
}
