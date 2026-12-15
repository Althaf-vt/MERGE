import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';

export const ADMIN_SESSION_AUTHORIZATION_FACADE = 'ADMIN_SESSION_AUTHORIZATION_FACADE';

export interface AdminSessionClaims {
  readonly role: AdminRole;
  readonly permissions: readonly AdminPermission[];
}

export interface IAdminSessionAuthorizationFacade {
  authorizeSession(adminId: string, sessionId: string): Promise<AdminSessionClaims>;
}
