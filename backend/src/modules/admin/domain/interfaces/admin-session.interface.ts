import {
  AdminPermission,
  AdminRole,
} from '../../../../shared/domain/enums/admin-rbac.enums';
import { AdminStatus } from '../enums/admin.enums';

export const ADMIN_SESSION_SERVICE = 'ADMIN_SESSION_SERVICE';

export interface AdminSessionData {
  sessionId: string;
  adminId: string;
  deviceInfo: string;
  ipAddress: string;
  lastActive: Date;
  createdAt: Date;
}

export interface AdminLiveRbacSnapshot {
  status: AdminStatus;
  role: AdminRole;
  permissions: AdminPermission[];
}

export interface IAdminSessionService {
  createSession(
    adminId: string,
    deviceInfo: string,
    ipAddress: string,
    ttlSeconds: number,
  ): Promise<string>;
  getSessions(adminId: string): Promise<AdminSessionData[]>;
  validateSession(adminId: string, sessionId: string): Promise<boolean>;
  refreshSession(
    adminId: string,
    sessionId: string,
    ttlSeconds: number,
  ): Promise<void>;
  revokeSession(adminId: string, sessionId: string): Promise<void>;
  revokeAllOtherSessions(
    adminId: string,
    currentSessionId: string,
  ): Promise<void>;
  revokeAllSessions(adminId: string): Promise<void>;
  getRbacSnapshot(adminId: string): Promise<AdminLiveRbacSnapshot | null>;
  setRbacSnapshot(
    adminId: string,
    snapshot: AdminLiveRbacSnapshot,
    ttlSeconds?: number,
  ): Promise<void>;
  invalidateRbacSnapshot(adminId: string): Promise<void>;
}
