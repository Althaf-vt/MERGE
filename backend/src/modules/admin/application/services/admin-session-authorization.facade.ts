import { Inject, Injectable } from '@nestjs/common';
import {
  AdminSessionClaims,
  IAdminSessionAuthorizationFacade,
} from '../interfaces/admin-session-authorization-facade.interface';
import {
  AUTHORIZE_ADMIN_SESSION_USE_CASE,
  IAuthorizeAdminSessionUseCase,
} from '../interfaces/authorize-admin-session.use-case.interface';

@Injectable()
export class AdminSessionAuthorizationFacade implements IAdminSessionAuthorizationFacade {
  constructor(
    @Inject(AUTHORIZE_ADMIN_SESSION_USE_CASE)
    private readonly _authorizeAdminSession: IAuthorizeAdminSessionUseCase,
  ) {}

  authorizeSession(adminId: string, sessionId: string): Promise<AdminSessionClaims> {
    return this._authorizeAdminSession.execute(adminId, sessionId);
  }
}
