export type ReportActivityDirection = 'FILED' | 'AGAINST';

export interface ReportUserActivityDto {
  id: string;
  reportCode: string;
  direction: ReportActivityDirection;
  reason: string;
  source: string;
  severityRank: number;
  status: string;
  actionTaken: string | null;
  createdAt: Date;
}

export const REPORTS_USER_ACTIVITY_FACADE = 'REPORTS_USER_ACTIVITY_FACADE';

// Strict Facade Contract: No Domain Entities leak through this interface.
export interface IReportsUserActivityFacade {
  getUserReportHistory(userId: string, limit?: number): Promise<ReportUserActivityDto[]>;
}
