import { Inject, Injectable } from '@nestjs/common';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import type { IUserRepository } from '../../domain/interfaces/user-repository.interface';
import { PASSWORD_HASHER } from '../../../../shared/domain/interfaces/password-hasher.interface';
import type { IPasswordHasher } from '../../../../shared/domain/interfaces/password-hasher.interface';
import { LoginUserDto } from '../dtos/login-user.dto';
import { TOKEN_SERVICE } from '../../../../shared/domain/interfaces/token-service.interface';
import type { ITokenservice } from '../../../../shared/domain/interfaces/token-service.interface';
import { ILoginUserUseCase, LoginUserResponse } from '../interfaces/login-user.use-case.interface';
import { IUserSessionService, USER_SESSION_SERVICE } from '../../../../shared/domain/interfaces/user-session.interface';
import { IUserAppConfig, USER_APP_CONFIG } from '../interfaces/user-app-config.interface';
import { UserResponseMapper } from '../mappers/user-response.mapper';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { USER_POLICY } from '../../domain/constants/user.constants';
import { AuthProvider, UserRole } from '../../domain/enums/user.enums';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { LOGIN_ATTEMPTS_SERVICE } from '../../domain/interfaces/login-attempts.interface';
import type { ILoginAttemptsService } from '../../domain/interfaces/login-attempts.interface';
import { resolveSessionTtlSeconds } from '../helpers/session-ttl.helper';

@Injectable()
export class LoginUserUseCase implements ILoginUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(PASSWORD_HASHER) private readonly _passwordHasher: IPasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly _tokenService: ITokenservice,
    @Inject(USER_SESSION_SERVICE) private readonly _sessionService: IUserSessionService,
    @Inject(USER_APP_CONFIG) private readonly _config: IUserAppConfig,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
    @Inject(LOGIN_ATTEMPTS_SERVICE) private readonly _loginAttemptsService: ILoginAttemptsService,
  ) {}

  private async _handleFailedCredentials(
    normalizedEmail: string,
    maxFailedAttempts: number,
    lockoutDurationSeconds: number,
  ): Promise<never> {
    const failureResult = await this._loginAttemptsService.recordFailure(
      normalizedEmail,
      maxFailedAttempts,
      lockoutDurationSeconds,
    );

    if (failureResult.isLocked) {
      throw new DomainException(
        ErrorCode.RATE_LIMIT_EXCEEDED,
        USER_ERROR_MESSAGES.TOO_MANY_FAILED_LOGIN_ATTEMPTS(failureResult.remainingLockSeconds),
      );
    }

    throw new DomainException(ErrorCode.INVALID_CREDENTIALS, USER_ERROR_MESSAGES.INVALID_CREDENTIALS);
  }

  async execute(dto: LoginUserDto, deviceInfo: string, ipAddress: string): Promise<LoginUserResponse> {
    const authPolicy = await this._authSettingsFacade.getAuthPolicy();
    if (!authPolicy.enableEmailLogin) {
      throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.EMAIL_LOGIN_DISABLED);
    }

    const normalizedEmail = dto.email.trim().toLowerCase();
    const remainingLockSeconds = await this._loginAttemptsService.getLockRemainingSeconds(normalizedEmail);
    if (remainingLockSeconds > 0) {
      throw new DomainException(
        ErrorCode.RATE_LIMIT_EXCEEDED,
        USER_ERROR_MESSAGES.TOO_MANY_FAILED_LOGIN_ATTEMPTS(remainingLockSeconds),
      );
    }

    const maxFailedAttempts = authPolicy.maxFailedLoginAttempts;
    const lockoutDurationSeconds = authPolicy.lockoutDurationMinutes * USER_POLICY.SECONDS_PER_MINUTE;

    const user = await this._userRepository.findByEmail(normalizedEmail);
    if (!user) {
      return this._handleFailedCredentials(normalizedEmail, maxFailedAttempts, lockoutDurationSeconds);
    }

    if (user.authProvider === AuthProvider.GOOGLE) {
      throw new DomainException(ErrorCode.INVALID_CREDENTIALS, USER_ERROR_MESSAGES.SOCIAL_LOGIN_GOOGLE);
    }

    if (!user.passwordHash) {
      return this._handleFailedCredentials(normalizedEmail, maxFailedAttempts, lockoutDurationSeconds);
    }

    const isPasswordValid = await this._passwordHasher.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      return this._handleFailedCredentials(normalizedEmail, maxFailedAttempts, lockoutDurationSeconds);
    }

    if (authPolicy.requireEmailVerification && !user.isEmailVerified) {
      throw new DomainException(ErrorCode.EMAIL_NOT_VERIFIED, USER_ERROR_MESSAGES.EMAIL_NOT_VERIFIED_LOGIN);
    }

    await this._loginAttemptsService.clearAttempts(normalizedEmail);
    user.recordLogin();
    await this._userRepository.update(user);

    const ttlSeconds = resolveSessionTtlSeconds(authPolicy.sessionTimeoutDays, this._config.sessionTtlSeconds);
    const sessionId = await this._sessionService.createSession(user.id!, deviceInfo, ipAddress, ttlSeconds);

    const payload = {
      userId: user.id!,
      email: user.email.getValue(),
      role: UserRole.USER,
      sessionId,
    };

    return {
      accessToken: this._tokenService.generateAccessToken(payload),
      refreshToken: this._tokenService.generateRefreshToken(payload, ttlSeconds),
      sessionTtlSeconds: ttlSeconds,
      user: UserResponseMapper.toResponse(user),
    };
  }
}
