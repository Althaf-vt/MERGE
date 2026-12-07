import { Inject, Injectable } from '@nestjs/common';
import {
  AdminLoginResponse,
  IAdminLoginUseCase,
} from '../interfaces/admin-login.use-case.interface';
import {
  ADMIN_REPOSITORY,
  IAdminRepository,
} from '../../domain/interfaces/admin-repository.interface';
import {
  IPasswordHasher,
  PASSWORD_HASHER,
} from '../../../../shared/domain/interfaces/password-hasher.interface';
import {
  ITokenservice,
  TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/token-service.interface';
import { AdminLoginDto } from '../dtos/admin-login.dto';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SESSION_SERVICE,
  IAdminSessionService,
} from '../../domain/interfaces/admin-session.interface';
import { AdminDtoMapper } from '../mappers/admin-dto.mapper';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import {
  ADMIN_APP_CONFIG,
  IAdminAppConfig,
} from '../interfaces/admin-app-config.interface';

@Injectable()
export class AdminLoginUseCase implements IAdminLoginUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
    @Inject(PASSWORD_HASHER) private readonly _passwordHasher: IPasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly _tokenService: ITokenservice,
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService,
    @Inject(ADMIN_APP_CONFIG) private readonly _config: IAdminAppConfig,
  ) {}
  async execute(
    dto: AdminLoginDto,
    deviceInfo: string,
    ipAddress: string,
  ): Promise<AdminLoginResponse> {
    const emailVo = new EmailVO(dto.email);

    // 1. Fetch admin by exact normalized email
    const admin = await this._adminRepository.findByEmail(emailVo.getValue());

    if (!admin) {
      throw new DomainException(
        ErrorCode.INVALID_CREDENTIALS,
        ADMIN_ERROR_MESSAGES.INVALID_CREDENTIALS,
      );
    }

    if (!admin.passwordHash) {
      throw new DomainException(
        ErrorCode.INVALID_CREDENTIALS,
        ADMIN_ERROR_MESSAGES.INVALID_CREDENTIALS,
      );
    }

    const isPasswordValid = await this._passwordHasher.compare(
      dto.password,
      admin.passwordHash,
    );

    if (!isPasswordValid) {
      throw new DomainException(
        ErrorCode.INVALID_CREDENTIALS,
        ADMIN_ERROR_MESSAGES.INVALID_CREDENTIALS,
      );
    }

    // 2. Domain invariant check (validates if account is active, updates lastLogin)
    admin.recordLogin();
    await this._adminRepository.update(admin);

    // Create per-device session in Redis for 7 days (matches refresh token lifespan)
    const ttlSeconds = this._config.refreshExpirationSeconds;
    const sessionId = await this._sessionService.createSession(
      admin.id!,
      deviceInfo,
      ipAddress,
      ttlSeconds,
    );

    await this._sessionService.setRbacSnapshot(admin.id!, {
      status: admin.status,
      role: admin.role,
      permissions: [...admin.permissions],
    });

    const payload = {
      userId: admin.id!,
      email: admin.email.getValue(),
      role: admin.role,
      permissions: admin.permissions,
      sessionId,
    };

    return {
      accessToken: this._tokenService.generateAccessToken(payload),
      refreshToken: this._tokenService.generateRefreshToken(payload),
      admin: AdminDtoMapper.toAuthResponseDto(admin),
    };
  }
}
