import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainEvent } from '../../../../../shared/domain/events/domain-events.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportActivityType, SupportSenderType } from '../../../domain/enums/support.enums';
import { SupportActivityMetadata } from '../../../domain/interfaces/support-activity.types';
import { ReplaySupportAssignmentAuditUseCase } from '../replay-support-assignment-audit.use-case';

const ACTIVITY_ID = 'assignment-activity';

describe('ReplaySupportAssignmentAuditUseCase', () => {
  function createReplay(metadata: SupportActivityMetadata, capacityOverridden: boolean) {
    const activityType = metadata.previousAssigneeId
      ? SupportActivityType.TICKET_REASSIGNED
      : SupportActivityType.TICKET_ASSIGNED;
    const activity = SupportTicketActivity.restore({
      id: ACTIVITY_ID,
      ticketId: 'ticket',
      activityType,
      actorType: SupportSenderType.ADMIN,
      actorId: 'supervisor',
      summary: 'Ticket assigned',
      capacityOverridden,
      metadata: { assigneeId: 'agent', ...metadata },
      createdAt: new Date('2026-12-01T00:00:00Z'),
    });
    const publish = jest.fn<Promise<void>, [DomainEvent]>().mockResolvedValue(undefined);
    const findById = jest.fn<Promise<SupportTicketActivity | null>, [string]>().mockResolvedValue(activity);
    const activities = { append: jest.fn(), findById, findByTicketId: jest.fn() };
    return { publish, replay: new ReplaySupportAssignmentAuditUseCase(activities, { publish }) };
  }

  it.each([
    [{ reason: '  Cover the queue  ' }, true, 'Cover the queue', null],
    [{}, false, null, null],
    [{ previousAssigneeId: 'agent-prev', reason: 'Reassign override' }, true, 'Reassign override', 'agent-prev'],
  ])('replays a saved activity with metadata %p', async (metadata, capacityOverridden, reason, previousAssigneeId) => {
    const { publish, replay } = createReplay(metadata, capacityOverridden);

    await replay.execute(ACTIVITY_ID);

    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        activityId: ACTIVITY_ID,
        ticketId: 'ticket',
        actorId: 'supervisor',
        assigneeId: 'agent',
        previousAssigneeId,
        reason,
        capacityOverridden,
        occuredOn: new Date('2026-12-01T00:00:00Z'),
      }),
    );
  });

  it.each<SupportActivityMetadata>([{}, { reason: '  ' }, { reason: 42 }])(
    'rejects an override with metadata %p',
    async (metadata) => {
      const { publish, replay } = createReplay(metadata, true);

      await expect(replay.execute(ACTIVITY_ID)).rejects.toMatchObject({
        code: ErrorCode.VALIDATION_FAILED,
        message: SUPPORT_ERROR_MESSAGES.ACTIVITY_NOT_AUDITABLE,
      });
      expect(publish).not.toHaveBeenCalled();
    },
  );
});
