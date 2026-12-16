import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ITokenservice } from '../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService } from '../../../../shared/domain/interfaces/user-session.interface';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { UserAggregate } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user.enums';
import { UserResponseDto } from '../dtos/user-response.dto';
import { UserResponseMapper } from '../mappers/user-response.mapper';
import { resolveSessionTtlSeconds } from './session-ttl.helper';

export interface IssueUserAuthSessionParams {
  user: UserAggregate;
  deviceInfo: string;
  ipAddress: string;
  sessionTimeoutDays: number;
  fallbackTtlSeconds: number;
  sessionService: IUserSessionService;
  tokenService: ITokenservice;
}

export interface IssuedUserAuthSession {
  accessToken: string;
  refreshToken: string;
  sessionTtlSeconds: number;
  user: UserResponseDto;
}
  // Creates a Redis user session and signs matching access and refresh tokens
  // using the resolved session timeout policy.
export async function issueUserAuthSession(params: IssueUserAuthSessionParams): Promise<IssuedUserAuthSession> {
  if (!params.user.id) {
    throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, USER_ERROR_MESSAGES.USER_IDENTIFICATION_FAILED);
  }

  const ttlSeconds = resolveSessionTtlSeconds(params.sessionTimeoutDays, params.fallbackTtlSeconds);
  const sessionId = await params.sessionService.createSession(
    params.user.id,
    params.deviceInfo,
    params.ipAddress,
    ttlSeconds,
  );

  const payload = {
    userId: params.user.id,
    email: params.user.email.getValue(),
    role: UserRole.USER,
    sessionId,
  };

  return UserResponseMapper.toAuthenticatedSessionResult(
    params.user,
    params.tokenService.generateAccessToken(payload),
    params.tokenService.generateRefreshToken(payload, ttlSeconds),
    ttlSeconds,
  );
}
