import { FacadeAdminTeamAuditMetricsDto } from '../interfaces/admin-metrics-facade.interface';

export interface AdminTeamAuditMetricsSource {
  readonly totalAdmins: number;
  readonly activeAdmins: number;
  readonly invitedAdmins: number;
  readonly suspendedAdmins: number;
  readonly supportAvailableAdmins: number;
  readonly auditEventsInRange: number;
}

export class AdminTeamAuditMetricsDtoMapper {
  public static toFacadeDto(source: AdminTeamAuditMetricsSource): FacadeAdminTeamAuditMetricsDto {
    return {
      totalAdmins: source.totalAdmins,
      activeAdmins: source.activeAdmins,
      invitedAdmins: source.invitedAdmins,
      suspendedAdmins: source.suspendedAdmins,
      supportAvailableAdmins: source.supportAvailableAdmins,
      auditEventsInRange: source.auditEventsInRange,
    };
  }
}
