import {
  FacadeCastingDirectorDateRangeDto,
  FacadeCastingDirectorMetricsDto,
} from './casting-director-metrics-facade.interface';

export const GET_CASTING_DASHBOARD_METRICS_USE_CASE = 'GET_CASTING_DASHBOARD_METRICS_USE_CASE';

export interface IGetCastingDashboardMetricsUseCase {
  execute(range?: FacadeCastingDirectorDateRangeDto): Promise<FacadeCastingDirectorMetricsDto>;
}
