import { SUPPORT_ROUND_ROBIN_BASE_ELIGIBILITY } from '../constants/support.constants';
import { ClassificationStatus, SupportRoutingPoolKey, TicketPriority } from '../enums/support.enums';
import {
  SupportRoundRobinCandidate,
  SupportRoundRobinEligibilityCriteria,
} from '../interfaces/support-round-robin-eligibility.types';

export class SupportRoundRobinEligibilityVO {
  private constructor(public readonly criteria: SupportRoundRobinEligibilityCriteria) {}

  public static forPool(poolKey: SupportRoutingPoolKey): SupportRoundRobinEligibilityVO {
    const base = SUPPORT_ROUND_ROBIN_BASE_ELIGIBILITY;
    return new SupportRoundRobinEligibilityVO(
      poolKey === SupportRoutingPoolKey.SAFETY
        ? {
            ...base,
            triageException: {
              priority: TicketPriority.P0,
              classificationStatus: ClassificationStatus.NEEDS_MANUAL_TRIAGE,
            },
          }
        : { ...base, excludedPriority: TicketPriority.P0 },
    );
  }

  public matches(candidate: SupportRoundRobinCandidate): boolean {
    const { ticketStatuses, assignmentStatus, classificationStatuses, excludedPriority, triageException } =
      this.criteria;
    return (
      candidate.assignmentStatus === assignmentStatus &&
      ticketStatuses.includes(candidate.ticketStatus) &&
      (excludedPriority === undefined || candidate.priority !== excludedPriority) &&
      (classificationStatuses.includes(candidate.classificationStatus) ||
        (triageException !== undefined &&
          candidate.priority === triageException.priority &&
          candidate.classificationStatus === triageException.classificationStatus))
    );
  }
}
