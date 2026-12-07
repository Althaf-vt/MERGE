import { Inject, Injectable } from '@nestjs/common';
import {
  AdminRefreshTokenResponse,
  IAdminRefreshTokenUseCase,
} from '../interfaces/admin-refresh-token.use-case.interface';
import {
  ADMIN_REPOSITORY,
  IAdminRepository,
} from '../../domain/interfaces/admin-repository.interface';
import {
  ITokenservice,
  TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/token-service.interface';
import {
  ADMIN_SESSION_SERVICE,
  IAdminSessionService,
} from '../../domain/interfaces/admin-session.interface';
import { AdminStatus } from '../../domain/enums/admin.enums';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AdminDtoMapper } from '../mappers/admin-dto.mapper';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import {
  ADMIN_APP_CONFIG,
  IAdminAppConfig,
} from '../interfaces/admin-app-config.interface';

@Injectable()
export class AdminRefreshTokenUseCase implements IAdminRefreshTokenUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
    @Inject(TOKEN_SERVICE) private readonly _tokenService: ITokenservice,
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService, // <-- INJECT THIS
    @Inject(ADMIN_APP_CONFIG) private readonly _config: IAdminAppConfig,
  ) {}

  async execute(token: string): Promise<AdminRefreshTokenResponse> {
    const payload = this._tokenService.verifyRefreshToken(token);
    if (!payload) {
      throw new DomainException(
        ErrorCode.TOKEN_INVALID,
        ADMIN_ERROR_MESSAGES.INVALID_REFRESH_TOKEN,
      );
    }

    if (!payload.sessionId) {
      throw new DomainException(
        ErrorCode.UNAUTHORIZED,
        ADMIN_ERROR_MESSAGES.SESSION_ID_MISSING,
      );
    }

    // 1. STRICT CHECK: Does the per-device Redis session still exist?
    const hasSession = await this._sessionService.validateSession(
      payload.userId,
      payload.sessionId,
    );
    if (!hasSession) {
      throw new DomainException(
        ErrorCode.UNAUTHORIZED,
        ADMIN_ERROR_MESSAGES.SESSION_FORCEFULLY_TERMINATED,
      );
    }

    const admin = await this._adminRepository.findById(payload.userId);

    if (!admin || admin.status !== AdminStatus.ACTIVE) {
      throw new DomainException(
        ErrorCode.INVALID_CREDENTIALS,
        ADMIN_ERROR_MESSAGES.ACCOUNT_INACTIVE_OR_DELETED,
      );
    }

    const newPayload = {
      userId: admin.id!,
      email: admin.email.getValue(),
      role: admin.role,
      permissions: admin.permissions,
      sessionId: payload.sessionId,
    };

    // 2. Keep the session alive for another 7 days and warm live RBAC cache
    const ttlSeconds = this._config.refreshExpirationSeconds;
    await Promise.all([
      this._sessionService.refreshSession(
        admin.id!,
        payload.sessionId,
        ttlSeconds,
      ),
      this._sessionService.setRbacSnapshot(admin.id!, {
        status: admin.status,
        role: admin.role,
        permissions: [...admin.permissions],
      }),
    ]);

    return {
      accessToken: this._tokenService.generateAccessToken(newPayload),
      refreshToken: this._tokenService.generateRefreshToken(newPayload),
      admin: AdminDtoMapper.toAuthResponseDto(admin),
    };
  }
}
