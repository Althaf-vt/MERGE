import { Inject, Injectable } from '@nestjs/common';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { IGetReportsDashboardMetricsUseCase } from '../interfaces/get-reports-dashboard-metrics.use-case.interface';
import { FacadeReportsMetricsDto } from '../interfaces/reports-metrics-facade.interface';

@Injectable()
export class GetReportsDashboardMetricsUseCase implements IGetReportsDashboardMetricsUseCase {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly _reportRepository: IReportRepository,
  ) {}

  async execute(): Promise<FacadeReportsMetricsDto> {
    return this._reportRepository.getDashboardMetrics();
  }
}
