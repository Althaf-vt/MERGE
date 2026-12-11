import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportTicketActivityRepository,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../../domain/interfaces/support-ticket-activity-repository.interface';
import { IReplaySupportAssignmentAuditUseCase } from '../interfaces/replay-support-assignment-audit.use-case.interface';
import { SupportTicketActivityEventMapper } from '../mappers/support-ticket-activity-event.mapper';

@Injectable()
export class ReplaySupportAssignmentAuditUseCase implements IReplaySupportAssignmentAuditUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY)
    private readonly _activities: Pick<ISupportTicketActivityRepository, 'findById'>,
    @Inject(DOMAIN_EVENT_PUBLISHER) private readonly _events: IDomainEventPublisher,
  ) {}

  public async execute(activityId: string): Promise<void> {
    const activity = await this._activities.findById(activityId);
    if (!activity) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.ASSIGNMENT_ACTIVITY_NOT_FOUND);
    }
    await this._events.publish(SupportTicketActivityEventMapper.toAssignmentCommitted(activity));
  }
}
