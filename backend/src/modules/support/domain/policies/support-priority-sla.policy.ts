import { SUPPORT_BASE_PRIORITY_SCORES, SUPPORT_DEFAULT_SLA_MINUTES } from '../constants/support.constants';
import { TicketPriority } from '../enums/support.enums';
import { SlaWindowConfig } from '../interfaces/support-ticket.types';

export class SupportPrioritySlaPolicy {
  public static baseScoreForPriority(priority: TicketPriority): number {
    switch (priority) {
      case TicketPriority.P0:
        return SUPPORT_BASE_PRIORITY_SCORES.P0;
      case TicketPriority.P1:
        return SUPPORT_BASE_PRIORITY_SCORES.P1;
      case TicketPriority.P2:
        return SUPPORT_BASE_PRIORITY_SCORES.P2;
      case TicketPriority.P3:
        return SUPPORT_BASE_PRIORITY_SCORES.P3;
    }
  }

  public static slaWindowForPriority(
    priority: TicketPriority,
    windows: Readonly<Record<TicketPriority, SlaWindowConfig>> = SUPPORT_DEFAULT_SLA_MINUTES,
  ): Readonly<SlaWindowConfig> {
    switch (priority) {
      case TicketPriority.P0:
        return windows.P0;
      case TicketPriority.P1:
        return windows.P1;
      case TicketPriority.P2:
        return windows.P2;
      case TicketPriority.P3:
        return windows.P3;
    }
  }
}
