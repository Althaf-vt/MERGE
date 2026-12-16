import { Inject, Injectable } from '@nestjs/common';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { type IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { type ITokenservice, TOKEN_SERVICE } from '../../../../shared/domain/interfaces/token-service.interface';
import { RefreshTokenDto } from '../dtos/refresh-token.dto';
import { UserRole, UserStatus } from '../../domain/enums/user.enums';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { IRefreshTokenUseCase, RefreshTokenResponse } from '../interfaces/refresh-token.use-case.interface';
import { IUserSessionService, USER_SESSION_SERVICE } from '../../../../shared/domain/interfaces/user-session.interface';
import { IUserAppConfig, USER_APP_CONFIG } from '../interfaces/user-app-config.interface';
import { AUTH_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IAuthSettingsFacade } from '../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { resolveSessionTtlSeconds } from '../helpers/session-ttl.helper';
import { UserResponseMapper } from '../mappers/user-response.mapper';

@Injectable()
export class RefreshTokenUseCase implements IRefreshTokenUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(TOKEN_SERVICE) private readonly _tokenService: ITokenservice,
    @Inject(USER_SESSION_SERVICE) private readonly _sessionService: IUserSessionService,
    @Inject(USER_APP_CONFIG) private readonly _config: IUserAppConfig,
    @Inject(AUTH_SETTINGS_FACADE) private readonly _authSettingsFacade: IAuthSettingsFacade,
  ) {}

  async execute(paylod: RefreshTokenDto): Promise<RefreshTokenResponse> {
    // 1. Validate signature and expiration using the infrastructure service
    const payload = this._tokenService.verifyRefreshToken(paylod.refreshToken);
    if (!payload) {
      throw new DomainException(ErrorCode.TOKEN_INVALID, USER_ERROR_MESSAGES.INVALID_REFRESH_TOKEN);
    }

    if (!payload.sessionId) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, USER_ERROR_MESSAGES.SESSION_ID_MISSING);
    }

    const user = await this._userRepository.findById(payload.userId);
    if (!user || user.accountStatus !== UserStatus.ACTIVE) {
      throw new DomainException(ErrorCode.INVALID_CREDENTIALS, USER_ERROR_MESSAGES.ACCOUNT_INACTIVE_OR_DELETED);
    }
    if (!user.id) {
      throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, USER_ERROR_MESSAGES.USER_IDENTIFICATION_FAILED);
    }

    const authPolicy = await this._authSettingsFacade.getAuthPolicy();
    const ttlSeconds = resolveSessionTtlSeconds(authPolicy.sessionTimeoutDays, this._config.sessionTtlSeconds);

    // Atomically validate and renew the session so a racing revocation is never overwritten
    const isSessionRenewed = await this._sessionService.renewSession(payload.userId, payload.sessionId, ttlSeconds);
    if (!isSessionRenewed) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, USER_ERROR_MESSAGES.SESSION_EXPIRED_OR_REVOKED);
    }

    const newPayload = {
      userId: user.id,
      email: user.email.getValue(),
      role: UserRole.USER,
      sessionId: payload.sessionId,
    };

    return UserResponseMapper.toAuthenticatedSessionResult(
      user,
      this._tokenService.generateAccessToken(newPayload),
      this._tokenService.generateRefreshToken(newPayload, ttlSeconds),
      ttlSeconds,
    );
  }
}
