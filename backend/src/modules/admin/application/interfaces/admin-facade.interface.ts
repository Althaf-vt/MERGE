import { AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';

export const ADMIN_FACADE = 'ADMIN_FACADE';

export interface FacadeAdminSummaryDto {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  profilePhotoUrl: string | null;
}

export interface FacadeDailyQueueHealthPointDto {
  readonly date: string;
  readonly pendingCount: number;
}

export interface FacadeAdminDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeAdminModerationQueuesDto {
  readonly pendingPhotoVerifications: number;
  readonly pendingKycEscalations: number;
  readonly dailyQueueHistory30d: readonly FacadeDailyQueueHealthPointDto[];
}

export interface FacadeAdminTeamAuditMetricsDto {
  readonly totalAdmins: number;
  readonly activeAdmins: number;
  readonly invitedAdmins: number;
  readonly suspendedAdmins: number;
  readonly supportAvailableAdmins: number;
  readonly auditEventsInRange: number;
}

export interface IAdminFacade {
  getAdminSummariesByIds(adminIds: string[]): Promise<FacadeAdminSummaryDto[]>;
  invalidateAdminAuthCache(adminId: string): Promise<void>;
  revokeAllAdminSessions(adminId: string): Promise<void>;
  getModerationQueueMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminModerationQueuesDto>;
  getTeamAndAuditMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminTeamAuditMetricsDto>;
}
