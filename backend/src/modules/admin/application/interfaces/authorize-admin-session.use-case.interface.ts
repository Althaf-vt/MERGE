import { AdminSessionClaims } from './admin-session-authorization-facade.interface';

export const AUTHORIZE_ADMIN_SESSION_USE_CASE = 'AUTHORIZE_ADMIN_SESSION_USE_CASE';

export interface IAuthorizeAdminSessionUseCase {
  execute(adminId: string, sessionId: string): Promise<AdminSessionClaims>;
}
