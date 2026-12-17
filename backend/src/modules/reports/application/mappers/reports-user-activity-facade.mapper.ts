import { Report } from '../../domain/entities/report.entity';
import { ReportUserActivityDto } from '../interfaces/reports-user-activity-facade.interface';

export class ReportsUserActivityFacadeMapper {
  public static toDto(report: Report, userId: string): ReportUserActivityDto {
    return {
      id: report.id,
      reportCode: report.reportCode,
      direction: report.reporterId === userId ? 'FILED' : 'AGAINST',
      reason: report.reason,
      source: report.source,
      severityRank: report.severityRank,
      status: report.status,
      actionTaken: report.resolution?.actionTaken ?? null,
      createdAt: report.createdAt,
    };
  }

  public static toDtoList(reports: Report[], userId: string): ReportUserActivityDto[] {
    return reports.map((report) => ReportsUserActivityFacadeMapper.toDto(report, userId));
  }
}
