import { ITokenservice } from '../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService } from '../../../../shared/domain/interfaces/user-session.interface';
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

export async function issueUserAuthSession(params: IssueUserAuthSessionParams): Promise<IssuedUserAuthSession> {
  const ttlSeconds = resolveSessionTtlSeconds(params.sessionTimeoutDays, params.fallbackTtlSeconds);
  const sessionId = await params.sessionService.createSession(
    params.user.id!,
    params.deviceInfo,
    params.ipAddress,
    ttlSeconds,
  );

  const payload = {
    userId: params.user.id!,
    email: params.user.email.getValue(),
    role: UserRole.USER,
    sessionId,
  };

  return {
    accessToken: params.tokenService.generateAccessToken(payload),
    refreshToken: params.tokenService.generateRefreshToken(payload, ttlSeconds),
    sessionTtlSeconds: ttlSeconds,
    user: UserResponseMapper.toResponse(params.user),
  };
}
