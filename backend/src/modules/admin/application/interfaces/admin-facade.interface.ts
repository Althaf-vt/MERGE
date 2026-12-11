import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';

export const ADMIN_FACADE = 'ADMIN_FACADE';

export interface FacadeSupportAdminDto {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isAvailableForSupport: boolean;
}

export interface FacadeAdminSummaryDto {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  profilePhotoUrl: string | null;
}

export interface SupportAdminAuthorizationQuery {
  readonly adminId: string;
  readonly requiredPermissions: readonly AdminPermission[];
  readonly requireAvailability?: boolean;
}

export interface IAdminFacade {
  getEligibleSupportAdmins(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]>;
  isAdminAuthorizedForSupport(query: SupportAdminAuthorizationQuery): Promise<boolean>;
  getAdminSummariesByIds(adminIds: string[]): Promise<FacadeAdminSummaryDto[]>;
  invalidateAdminAuthCache(adminId: string): Promise<void>;
  revokeAllAdminSessions(adminId: string): Promise<void>;
}
