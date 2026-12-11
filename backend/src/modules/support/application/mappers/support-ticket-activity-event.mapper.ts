import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  SUPPORT_ASSIGNMENT_COMMITTED,
  SupportAssignmentCommittedEvent,
} from '../../../../shared/domain/events/support-assignment-events.contract';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportActivityType, SupportSenderType } from '../../domain/enums/support.enums';

export class SupportTicketActivityEventMapper {
  public static toAssignmentCommitted(activity: SupportTicketActivity): SupportAssignmentCommittedEvent {
    const { id: activityId, actorId, actorType, activityType, ticketId, capacityOverridden } = activity;
    const { assigneeId, previousAssigneeId, reason } = activity.metadata;
    const isAssignment = activityType === SupportActivityType.TICKET_ASSIGNED && previousAssigneeId == null;
    const isReassignment =
      activityType === SupportActivityType.TICKET_REASSIGNED &&
      typeof previousAssigneeId === 'string' &&
      Boolean(previousAssigneeId);
    const auditReason = typeof reason === 'string' ? reason.trim() || null : null;
    if (
      !activityId ||
      !actorId ||
      actorType !== SupportSenderType.ADMIN ||
      !ticketId ||
      typeof assigneeId !== 'string' ||
      !assigneeId ||
      (!isAssignment && !isReassignment) ||
      (capacityOverridden && !auditReason)
    ) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ACTIVITY_NOT_AUDITABLE);
    }

    return {
      eventName: SUPPORT_ASSIGNMENT_COMMITTED,
      occuredOn: activity.createdAt,
      activityId,
      ticketId,
      actorId,
      assigneeId,
      previousAssigneeId: isReassignment ? previousAssigneeId : null,
      capacityOverridden,
      reason: auditReason,
    };
  }
}
