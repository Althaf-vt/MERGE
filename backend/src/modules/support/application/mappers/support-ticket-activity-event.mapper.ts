import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  SUPPORT_ASSIGNMENT_COMMITTED,
  SupportAssignmentCommittedEvent,
} from '../../../../shared/domain/events/support-assignment-events.contract';
import {
  SUPPORT_TICKET_INTAKE_COMMITTED,
  SupportTicketIntakeCommittedEvent,
} from '../../../../shared/domain/events/support-ticket-intake-audit-events.contract';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SubmissionChannel, SupportActivityType, SupportSenderType } from '../../domain/enums/support.enums';
import { SupportCapacityOverrideReasonVO } from '../../domain/value-objects/support-capacity-override-reason.vo';

export class SupportTicketActivityEventMapper {
  public static toAssignmentCommitted(activity: SupportTicketActivity): SupportAssignmentCommittedEvent {
    const { id: activityId, actorId, actorType, activityType, ticketId, capacityOverridden } = activity;
    const { assigneeId, previousAssigneeId, reason } = activity.metadata;
    const isAssignment = activityType === SupportActivityType.TICKET_ASSIGNED && previousAssigneeId == null;
    const isReassignment =
      activityType === SupportActivityType.TICKET_REASSIGNED &&
      typeof previousAssigneeId === 'string' &&
      Boolean(previousAssigneeId);
    if (
      !activityId ||
      !actorId ||
      actorType !== SupportSenderType.ADMIN ||
      !ticketId ||
      typeof assigneeId !== 'string' ||
      !assigneeId ||
      (!isAssignment && !isReassignment)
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
      reason: SupportTicketActivityEventMapper.toAuditReason(reason, capacityOverridden),
    };
  }

  public static toTicketIntakeCommitted(
    activity: SupportTicketActivity,
    submissionChannel: SubmissionChannel,
  ): SupportTicketIntakeCommittedEvent {
    const { id: activityId, ticketId, activityType } = activity;
    if (!activityId || !ticketId || activityType !== SupportActivityType.TICKET_CREATED || !submissionChannel) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INTAKE_ACTIVITY_NOT_AUDITABLE);
    }

    return {
      eventName: SUPPORT_TICKET_INTAKE_COMMITTED,
      occuredOn: activity.createdAt,
      activityId,
      ticketId,
      submissionChannel,
    };
  }

  private static toAuditReason(reason: unknown, capacityOverridden: boolean): string | null {
    try {
      return SupportCapacityOverrideReasonVO.forAssignment(reason, capacityOverridden)?.value ?? null;
    } catch (error: unknown) {
      if (!(error instanceof DomainException) || error.code !== ErrorCode.VALIDATION_FAILED) throw error;
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ACTIVITY_NOT_AUDITABLE);
    }
  }
}
