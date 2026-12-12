import { SupportTicketOperationalMetrics } from '../../domain/interfaces/support-ticket.types';
import { SupportOperationalMetricsResponseDto } from '../dtos/support-ticket-response.dto';

export class SupportTicketOperationalMetricsDtoMapper {
  public static toResponseDto(metrics: SupportTicketOperationalMetrics): SupportOperationalMetricsResponseDto {
    return {
      totalTicketCount: metrics.totalTicketCount,
      responseTimesByPriorityAndCategory: metrics.responseTimesByPriorityAndCategory,
      slaBreachCount: metrics.slaBreachCount,
      activeEscalationCount: metrics.activeEscalationCount,
      unassignedBacklogCount: metrics.unassignedBacklogCount,
      oldestWaitingTicketAgeMs: metrics.oldestWaitingTicketAgeMs,
      activeWorkloadByAdmin: metrics.activeWorkloadByAdmin,
      classificationPendingCount: metrics.classificationPendingCount,
      manualTriageCount: metrics.manualTriageCount,
      humanOverrideCount: metrics.humanOverrideCount,
      reopenedTicketCount: metrics.reopenedTicketCount,
    };
  }
}
