import {
  AdminPermission,
  AdminRole,
} from '../../../../shared/domain/enums/admin-rbac.enums';
import { AdminStatus } from '../enums/admin.enums';

export const ADMIN_SESSION_SERVICE = 'ADMIN_SESSION_SERVICE';

export interface AdminLiveRbacSnapshot {
  status: AdminStatus;
  role: AdminRole;
  permissions: AdminPermission[];
}

export interface IAdminSessionService {
  createSession(adminId: string, ttlSeconds: number): Promise<void>;
  hasValidSession(adminId: string): Promise<boolean>;
  deleteSession(adminId: string): Promise<void>;
  getRbacSnapshot(adminId: string): Promise<AdminLiveRbacSnapshot | null>;
  setRbacSnapshot(
    adminId: string,
    snapshot: AdminLiveRbacSnapshot,
    ttlSeconds?: number,
  ): Promise<void>;
  invalidateRbacSnapshot(adminId: string): Promise<void>;
}
