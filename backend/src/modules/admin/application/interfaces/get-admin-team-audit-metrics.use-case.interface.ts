import { FacadeAdminDateRangeDto, FacadeAdminTeamAuditMetricsDto } from './admin-metrics-facade.interface';

export const GET_ADMIN_TEAM_AUDIT_METRICS_USE_CASE = 'GET_ADMIN_TEAM_AUDIT_METRICS_USE_CASE';

export interface IGetAdminTeamAuditMetricsUseCase {
  execute(range?: FacadeAdminDateRangeDto): Promise<FacadeAdminTeamAuditMetricsDto>;
}
