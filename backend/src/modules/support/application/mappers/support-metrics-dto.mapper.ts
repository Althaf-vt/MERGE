import { SupportDashboardMetricsSnapshot } from '../../domain/interfaces/support-ticket-repository.interface';
import { FacadeSupportMetricsDto } from '../interfaces/support-metrics-facade.interface';

export class SupportMetricsDtoMapper {
  public static toFacadeDto(snapshot: SupportDashboardMetricsSnapshot): FacadeSupportMetricsDto {
    return {
      openTickets: snapshot.openTickets,
      unassignedTickets: snapshot.unassignedTickets,
      slaBreachedTickets: snapshot.slaBreachedTickets,
    };
  }
}
