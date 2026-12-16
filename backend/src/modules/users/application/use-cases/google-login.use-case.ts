import { Inject, Injectable } from '@nestjs/common';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { GoogleLoginResult, IGoogleLoginUseCase } from '../interfaces/google-login.use-case.interface';
import { IGoogleAuthService, GOOGLE_AUTH_SERVICE } from '../../domain/interfaces/google-auth-service.interface';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { GoogleLoginDto } from '../dtos/google-login.dto';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { UserAggregate } from '../../domain/entities/user.entity';
import { AuthProvider, UserRole, UserStatus } from '../../domain/enums/user.enums';
import { ITokenservice, TOKEN_SERVICE } from '../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService, USER_SESSION_SERVICE } from '../../../../shared/domain/interfaces/user-session.interface';
import { IUserAppConfig, USER_APP_CONFIG } from '../interfaces/user-app-config.interface';
import { UserResponseMapper } from '../mappers/user-response.mapper';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../domain/constants/user.constants';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { resolveSessionTtlSeconds } from '../helpers/session-ttl.helper';

@Injectable()
export class GoogleLoginUseCase implements IGoogleLoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(TOKEN_SERVICE) private readonly _tokenService: ITokenservice,
    @Inject(USER_SESSION_SERVICE) private readonly _sessionService: IUserSessionService,
    @Inject(GOOGLE_AUTH_SERVICE) private readonly _googleAuthService: IGoogleAuthService,
    @Inject(USER_APP_CONFIG) private readonly _config: IUserAppConfig,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  async execute(dto: GoogleLoginDto, deviceInfo: string, ipAddress: string): Promise<GoogleLoginResult> {
    const authPolicy = await this._authSettingsFacade.getAuthPolicy();
    if (!authPolicy.enableGoogleLogin) {
      throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.GOOGLE_LOGIN_DISABLED);
    }

    const payload = await this._googleAuthService.verifyToken(dto.idToken);

    if (!payload) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_GOOGLE_TOKEN_PAYLOAD);
    }

    const emailVo = new EmailVO(payload.email);
    let user = await this._userRepository.findByEmail(emailVo.getValue());

    if (!user) {
      if (!authPolicy.allowRegistrations) {
        throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.REGISTRATION_CLOSED);
      }

      user = new UserAggregate({
        email: emailVo,
        passwordHash: null,
        authProvider: AuthProvider.GOOGLE,
        isEmailVerified: true,
        accountStatus: UserStatus.ACTIVE,
        kycCompleted: false,
        onboardingStep: USER_POLICY.ONBOARDING_STEPS.GOOGLE_INITIAL,
        onboardingCompleted: false,
        profileCompleted: false,
        castingDirectorCompleted: false,
        lumenEnabled: true,
        dailyMatchHours: [],
        lumenRecommendationGeneratedToday: 0,
        lastLumenReset: new Date(),
      });

      await this._userRepository.create(user);
      const persistedUser = await this._userRepository.findByEmail(emailVo.getValue());
      if (persistedUser) user = persistedUser;
    } else {
      user.recordLogin();
      await this._userRepository.update(user);
    }

    if (!user.id) {
      throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, USER_ERROR_MESSAGES.USER_IDENTIFICATION_FAILED);
    }

    const ttlSeconds = resolveSessionTtlSeconds(authPolicy.sessionTimeoutDays, this._config.sessionTtlSeconds);
    const sessionId = await this._sessionService.createSession(user.id, deviceInfo, ipAddress, ttlSeconds);

    const tokenPayload = {
      userId: user.id,
      email: user.email.getValue(),
      role: UserRole.USER,
      sessionId,
    };

    const accessToken = this._tokenService.generateAccessToken(tokenPayload);
    const refreshToken = this._tokenService.generateRefreshToken(tokenPayload, ttlSeconds);

    return {
      accessToken,
      refreshToken,
      sessionTtlSeconds: ttlSeconds,
      user: UserResponseMapper.toResponse(user),
    };
  }
}
