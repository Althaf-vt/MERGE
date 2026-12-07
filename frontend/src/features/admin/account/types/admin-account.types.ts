import type { AdminPermission, AdminRole } from '../../../../shared/admin/constants/admin-rbac.constants';

export type AdminAccountStatus = 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export interface AdminAccountProfileDto {
    id: string;
    email: string;
    fullName: string;
    role: AdminRole;
    permissions: AdminPermission[];
    status: AdminAccountStatus;
    isAvailableForSupport: boolean;
    profilePhotoUrl: string | null;
    lastLoginAt: string | null;
}

export interface AdminSessionItemDto {
    sessionId: string;
    deviceInfo: string;
    ipAddress: string;
    lastActive: string;
    createdAt: string;
    isCurrent: boolean;
}

export interface UpdateAdminProfilePayload {
    fullName: string;
}

export interface ChangeAdminPasswordPayload {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    revokeOtherSessions: boolean;
}

export interface ToggleSupportAvailabilityPayload {
    isAvailable: boolean;
}
