import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';

export const ADMIN_SUPPORT_FACADE = 'ADMIN_SUPPORT_FACADE';

export interface FacadeSupportAdminDto {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  permissions: AdminPermission[];
  isAvailableForSupport: boolean;
}

export interface SupportAdminAuthorizationQuery {
  readonly adminId: string;
  readonly requiredPermissions: readonly AdminPermission[];
  readonly requireAvailability?: boolean;
}

export interface IAdminSupportAuthorizationFacade {
  isAdminAuthorizedForSupport(query: SupportAdminAuthorizationQuery): Promise<boolean>;
}

export interface IAdminSupportFacade extends IAdminSupportAuthorizationFacade {
  getEligibleSupportAdmins(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]>;
  getAssignableSupportAdmins(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]>;
}

export interface SupportSupervisorRecipientDto {
  readonly id: string;
  readonly email: string;
}

export interface IAdminSupportSupervisorRecipientFacade {
  getSupportSupervisorRecipients(requiresSafetyOversight: boolean): Promise<SupportSupervisorRecipientDto[]>;
}
