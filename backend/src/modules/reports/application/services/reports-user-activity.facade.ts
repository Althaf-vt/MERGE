import { Inject, Injectable } from '@nestjs/common';
import {
  GET_USER_REPORT_ACTIVITY_USE_CASE,
  IGetUserReportActivityUseCase,
} from '../interfaces/get-user-report-activity.use-case.interface';
import {
  IReportsUserActivityFacade,
  ReportUserActivityDto,
} from '../interfaces/reports-user-activity-facade.interface';

@Injectable()
export class ReportsUserActivityFacade implements IReportsUserActivityFacade {
  constructor(
    @Inject(GET_USER_REPORT_ACTIVITY_USE_CASE)
    private readonly _getUserReportActivityUseCase: IGetUserReportActivityUseCase,
  ) {}

  async getUserReportHistory(userId: string, limit?: number): Promise<ReportUserActivityDto[]> {
    return this._getUserReportActivityUseCase.execute(userId, limit);
  }
}
