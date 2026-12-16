jest.mock('@nestjs/event-emitter', () => ({
  OnEvent: () => () => undefined,
}));

import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import {
  SUPPORT_TICKET_INTAKE_COMMITTED,
  SupportTicketIntakeCommittedEvent,
} from '../../../../../shared/domain/events/support-ticket-intake-audit-events.contract';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_AUDIT_ERROR_MESSAGES, ADMIN_AUDIT_SYSTEM_ACTOR } from '../../../domain/constants/admin-audit.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { IRecordAdminAuditLogUseCase } from '../../interfaces/admin-audit.use-cases.interface';
import { SupportTicketIntakeAuditListener } from '../support-ticket-intake-audit.listener';

describe('SupportTicketIntakeAuditListener', () => {
  it('maps committed support intake event to SUPPORT_TICKET_CREATED with System attribution and idempotency key', async () => {
    const recordExecuteMock = jest.fn().mockResolvedValue(undefined);
    const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordExecuteMock };
    const listener = new SupportTicketIntakeAuditListener(recordUseCase);
    const occuredOn = new Date('2026-12-16T02:00:00.000Z');

    await listener.recordTicketIntake({
      eventName: SUPPORT_TICKET_INTAKE_COMMITTED,
      occuredOn,
      activityId: 'act-intake-1',
      ticketId: 'ticket-100',
      submissionChannel: 'AUTHENTICATED_IN_APP',
    });

    expect(recordExecuteMock).toHaveBeenCalledWith({
      supportActivityId: 'act-intake-1',
      adminId: ADMIN_AUDIT_SYSTEM_ACTOR.ADMIN_ID,
      adminName: ADMIN_AUDIT_SYSTEM_ACTOR.ADMIN_NAME,
      action: AdminAuditAction.SUPPORT_TICKET_CREATED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
      resourceId: 'ticket-100',
      details: { channel: 'AUTHENTICATED_IN_APP' },
      createdAt: occuredOn,
    });
  });

  it.each([
    {
      label: 'blank activityId',
      event: {
        eventName: SUPPORT_TICKET_INTAKE_COMMITTED,
        occuredOn: new Date('2026-12-16T02:00:00.000Z'),
        activityId: '   ',
        ticketId: 'ticket-100',
        submissionChannel: 'PUBLIC_WEB',
      },
    },
    {
      label: 'missing ticketId',
      event: {
        eventName: SUPPORT_TICKET_INTAKE_COMMITTED,
        occuredOn: new Date('2026-12-16T02:00:00.000Z'),
        activityId: 'act-intake-2',
        ticketId: '',
        submissionChannel: 'APPEAL',
      },
    },
    {
      label: 'blank submissionChannel',
      event: {
        eventName: SUPPORT_TICKET_INTAKE_COMMITTED,
        occuredOn: new Date('2026-12-16T02:00:00.000Z'),
        activityId: 'act-intake-3',
        ticketId: 'ticket-100',
        submissionChannel: '  ',
      },
    },
    {
      label: 'invalid occuredOn timestamp',
      event: {
        eventName: SUPPORT_TICKET_INTAKE_COMMITTED,
        occuredOn: new Date('invalid-date'),
        activityId: 'act-intake-4',
        ticketId: 'ticket-100',
        submissionChannel: 'PUBLIC_WEB',
      },
    },
  ] satisfies Array<{ label: string; event: SupportTicketIntakeCommittedEvent }>)(
    'rejects incomplete event ($label) without recording an audit row',
    async ({ event }) => {
      const recordExecuteMock = jest.fn().mockResolvedValue(undefined);
      const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordExecuteMock };
      const listener = new SupportTicketIntakeAuditListener(recordUseCase);

      expect.assertions(4);
      try {
        await listener.recordTicketIntake(event);
      } catch (error: unknown) {
        expect(error).toBeInstanceOf(DomainException);
        if (error instanceof DomainException) {
          expect(error.code).toBe(ErrorCode.VALIDATION_FAILED);
          expect(error.message).toBe(ADMIN_AUDIT_ERROR_MESSAGES.INCOMPLETE_SUPPORT_INTAKE_EVENT);
        }
      }
      expect(recordExecuteMock).not.toHaveBeenCalled();
    },
  );
});
