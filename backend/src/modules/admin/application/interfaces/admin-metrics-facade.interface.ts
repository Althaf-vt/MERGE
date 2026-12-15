export const ADMIN_METRICS_FACADE = 'ADMIN_METRICS_FACADE';

export interface FacadeAdminDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeDailyQueueHealthPointDto {
  readonly date: string;
  readonly pendingCount: number;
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

export interface IAdminMetricsFacade {
  getModerationQueueMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminModerationQueuesDto>;
  getTeamAndAuditMetrics(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminTeamAuditMetricsDto>;
}
