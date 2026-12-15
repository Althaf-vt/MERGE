import { ReportsDashboardMetricsSnapshot } from '../../domain/interfaces/report-repository.interface';
import { FacadeReportsMetricsDto } from '../interfaces/reports-metrics-facade.interface';

export class ReportsMetricsDtoMapper {
  public static toFacadeDto(snapshot: ReportsDashboardMetricsSnapshot): FacadeReportsMetricsDto {
    return {
      openReports: snapshot.openReports,
      claimedReports: snapshot.claimedReports,
      resolvedReports: snapshot.resolvedReports,
    };
  }
}
