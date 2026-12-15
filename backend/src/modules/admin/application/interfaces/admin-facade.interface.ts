import { AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';

export const ADMIN_FACADE = 'ADMIN_FACADE';

export interface FacadeAdminSummaryDto {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  profilePhotoUrl: string | null;
}

export interface FacadeAdminModerationQueuesDto {
  readonly pendingPhotoVerifications: number;
  readonly pendingKycEscalations: number;
}

export interface IAdminFacade {
  getAdminSummariesByIds(adminIds: string[]): Promise<FacadeAdminSummaryDto[]>;
  invalidateAdminAuthCache(adminId: string): Promise<void>;
  revokeAllAdminSessions(adminId: string): Promise<void>;
  getModerationQueueMetrics(): Promise<FacadeAdminModerationQueuesDto>;
}
