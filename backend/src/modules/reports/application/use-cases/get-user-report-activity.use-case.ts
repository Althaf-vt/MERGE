import { Inject, Injectable } from '@nestjs/common';
import { REPORT_PAGINATION_DEFAULTS } from '../../domain/constants/report.constants';
import { IReportRepository, REPORT_REPOSITORY } from '../../domain/interfaces/report-repository.interface';
import { IGetUserReportActivityUseCase } from '../interfaces/get-user-report-activity.use-case.interface';
import { ReportUserActivityDto } from '../interfaces/reports-user-activity-facade.interface';
import { ReportsUserActivityFacadeMapper } from '../mappers/reports-user-activity-facade.mapper';

@Injectable()
export class GetUserReportActivityUseCase implements IGetUserReportActivityUseCase {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly _reportRepository: IReportRepository,
  ) {}

  async execute(
    userId: string,
    limit: number = REPORT_PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  ): Promise<ReportUserActivityDto[]> {
    const boundedLimit = Math.min(
      Math.max(REPORT_PAGINATION_DEFAULTS.MIN_LIMIT, Math.floor(limit)),
      REPORT_PAGINATION_DEFAULTS.MAX_LIMIT,
    );
    const reports = await this._reportRepository.findUserActivityReports(userId, boundedLimit);
    return ReportsUserActivityFacadeMapper.toDtoList(reports, userId);
  }
}
