export const CASTING_DIRECTOR_METRICS_FACADE = 'CASTING_DIRECTOR_METRICS_FACADE';

export interface FacadeCastingDirectorDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeCastingDirectorMetricsDto {
  readonly totalSessions: number;
  readonly completedSessions: number;
  readonly inProgressSessions: number;
  readonly completedInRange: number;
}

export interface ICastingDirectorMetricsFacade {
  getDashboardMetrics(range?: FacadeCastingDirectorDateRangeDto): Promise<FacadeCastingDirectorMetricsDto>;
}
