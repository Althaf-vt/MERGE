import { ReportUserActivityDto } from './reports-user-activity-facade.interface';

export const GET_USER_REPORT_ACTIVITY_USE_CASE = Symbol('GET_USER_REPORT_ACTIVITY_USE_CASE');

export interface IGetUserReportActivityUseCase {
  execute(userId: string, limit?: number): Promise<ReportUserActivityDto[]>;
}
