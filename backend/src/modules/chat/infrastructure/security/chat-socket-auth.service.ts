import { Inject, Injectable } from '@nestjs/common';
import { AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ITokenservice, TOKEN_SERVICE } from '../../../../shared/domain/interfaces/token-service.interface';
import { IUserSessionService, USER_SESSION_SERVICE } from '../../../../shared/domain/interfaces/user-session.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import {
  AuthenticatedChatUser,
  IChatSocketAuthService,
  SocketHandshakeCredentials,
} from '../../application/interfaces/chat-socket-auth.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_REDIS_KEYS } from '../constants/chat-redis.constant';

@Injectable()
export class ChatSocketAuthService implements IChatSocketAuthService {
  constructor(
    @Inject(TOKEN_SERVICE) private readonly _tokenService: ITokenservice,
    @Inject(USER_SESSION_SERVICE) private readonly _sessionService: IUserSessionService,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
  ) {}

  async authenticateHandshake(credentials: SocketHandshakeCredentials): Promise<AuthenticatedChatUser> {
    const token = this._extractToken(credentials);
    if (!token) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, CHAT_ERROR_MESSAGES.SOCKET_AUTH_REQUIRED);
    }

    const payload = this._tokenService.verifyAccessToken(token);
    if (!payload) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, CHAT_ERROR_MESSAGES.SOCKET_INVALID_TOKEN);
    }

    if (payload.role === AdminRole.ADMIN || payload.role === AdminRole.SUPER_ADMIN) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.SOCKET_USER_FORBIDDEN);
    }

    const userId = payload.userId?.trim();
    const sessionId = payload.sessionId?.trim();
    if (!userId || !sessionId) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, CHAT_ERROR_MESSAGES.SOCKET_SESSION_INVALID);
    }

    const hasActiveSession = await this._sessionService.validateSession(userId, sessionId);
    if (!hasActiveSession) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, CHAT_ERROR_MESSAGES.SOCKET_SESSION_INVALID);
    }

    const isInteractable = await this._publicProfileFacade.isProfileInteractable(userId);
    if (!isInteractable) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.SOCKET_USER_FORBIDDEN);
    }

    return { userId, sessionId, email: payload.email };
  }

  private _extractToken(credentials: SocketHandshakeCredentials): string | null {
    const directToken = credentials.authToken?.trim();
    if (directToken) {
      return directToken.startsWith(CHAT_REDIS_KEYS.BEARER_PREFIX)
        ? directToken.slice(CHAT_REDIS_KEYS.BEARER_PREFIX.length).trim()
        : directToken;
    }

    const header = credentials.authorizationHeader?.trim();
    if (header && header.startsWith(CHAT_REDIS_KEYS.BEARER_PREFIX)) {
      const token = header.slice(CHAT_REDIS_KEYS.BEARER_PREFIX.length).trim();
      return token || null;
    }

    return null;
  }
}
