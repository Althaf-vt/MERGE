import { Inject, Injectable } from '@nestjs/common';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { IGetReportsDashboardMetricsUseCase } from '../interfaces/get-reports-dashboard-metrics.use-case.interface';
import { FacadeReportsMetricsDto } from '../interfaces/reports-metrics-facade.interface';
import { ReportsMetricsDtoMapper } from '../mappers/reports-metrics-dto.mapper';

@Injectable()
export class GetReportsDashboardMetricsUseCase implements IGetReportsDashboardMetricsUseCase {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly _reportRepository: IReportRepository,
  ) {}

  async execute(): Promise<FacadeReportsMetricsDto> {
    const snapshot = await this._reportRepository.getDashboardMetrics();
    return ReportsMetricsDtoMapper.toFacadeDto(snapshot);
  }
}
