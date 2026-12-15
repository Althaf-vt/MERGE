export const USER_METRICS_FACADE = 'USER_METRICS_FACADE';

export interface FacadeUserMetricsDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeUserKycHeatmapDayDto {
  readonly date: string;
  readonly label: string;
  readonly slots: readonly (number | null)[];
}

export interface FacadeUserDailyCountPointDto {
  readonly date: string;
  readonly count: number;
}

export interface FacadeUserMetricsDto {
  readonly totalUsers: number;
  readonly activeUsers: number;
  readonly suspendedUsers: number;
  readonly bannedUsers: number;
  readonly kycVerifiedUsers: number;
  readonly kycHeatmap: readonly FacadeUserKycHeatmapDayDto[];
  readonly dailySignups14d: readonly FacadeUserDailyCountPointDto[];
}

export interface IUserMetricsFacade {
  getDashboardMetrics(range?: FacadeUserMetricsDateRangeDto): Promise<FacadeUserMetricsDto>;
}
