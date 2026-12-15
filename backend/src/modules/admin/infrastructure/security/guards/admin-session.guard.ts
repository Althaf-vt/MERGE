import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import {
  ADMIN_SESSION_AUTHORIZATION_FACADE,
  IAdminSessionAuthorizationFacade,
} from '../../../application/interfaces/admin-session-authorization-facade.interface';
import { ADMIN_ERROR_MESSAGES } from '../../../domain/constants/admin-error-messages.constant';

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(
    @Inject(ADMIN_SESSION_AUTHORIZATION_FACADE)
    private readonly _sessionAuthorization: IAdminSessionAuthorizationFacade,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { user } = request;

    if (!user?.userId || !user.sessionId) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, ADMIN_ERROR_MESSAGES.AUTH_CONTEXT_MISSING);
    }

    const claims = await this._sessionAuthorization.authorizeSession(user.userId, user.sessionId);
    user.role = claims.role;
    user.permissions = [...claims.permissions];

    return true;
  }
}
