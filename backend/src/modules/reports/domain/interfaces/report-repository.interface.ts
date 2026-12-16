import { Report } from '../entities/report.entity';
import {
  AppendReportEvidenceParams,
  ReportQueuePageQuery,
  ReportQueuePageResult,
  ResolveAndBulkCloseReportsParams,
  ResolveAndBulkCloseReportsResult,
  UpdateReportAiTriageParams,
} from './report.types';

export interface ReportsDashboardMetricsSnapshot {
  readonly openReports: number;
  readonly claimedReports: number;
  readonly resolvedReports: number;
}

export const REPORT_REPOSITORY = Symbol('REPORT_REPOSITORY');

export interface IReportRepository {
  create(report: Report): Promise<Report>;
  findById(reportId: string): Promise<Report | null>;
  findPendingByReporterAndTarget(reporterId: string, reportedUserId: string): Promise<Report | null>;
  appendEvidenceAtomically(params: AppendReportEvidenceParams): Promise<Report | null>;
  claimAtomically(reportId: string, adminId: string, now: Date, claimExpiresAt?: Date | null): Promise<Report | null>;
  releaseClaimAtomically(reportId: string, adminId: string, isSuperAdmin: boolean, now: Date): Promise<Report | null>;
  takeoverClaimAtomically(
    reportId: string,
    superAdminId: string,
    expectedVersion: number,
    now: Date,
    claimExpiresAt?: Date | null,
  ): Promise<Report | null>;
  saveResolutionWithBulkClose(params: ResolveAndBulkCloseReportsParams): Promise<ResolveAndBulkCloseReportsResult>;
  updateAiTriageAtomically(params: UpdateReportAiTriageParams): Promise<Report | null>;
  countDistinctOpenReporters(reportedUserId: string): Promise<number>;
  countFalseReportsByReporter(reporterId: string): Promise<number>;
  countReportsByReporterSince(reporterId: string, since: Date): Promise<number>;
  countOpenReportsByTargetIds(reportedUserIds: readonly string[]): Promise<Readonly<Record<string, number>>>;
  findQueuePage(query: ReportQueuePageQuery): Promise<ReportQueuePageResult<Report>>;
  findOtherOpenReports(reportedUserId: string, excludeReportId: string): Promise<Report[]>;
  findPastReportHistory(reportedUserId: string, excludeReportId: string): Promise<Report[]>;
  findUserActivityReports(userId: string, limit: number): Promise<Report[]>;
  getDashboardMetrics(): Promise<ReportsDashboardMetricsSnapshot>;
}
