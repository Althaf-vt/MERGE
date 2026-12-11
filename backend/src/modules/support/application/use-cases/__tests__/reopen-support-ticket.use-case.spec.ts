import { Test } from '@nestjs/testing';
import { SYSTEM_SETTINGS_FACADE } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, TicketPriority, TicketStatus } from '../../../domain/enums/support.enums';
import {
  ISupportTicketLifecycleTransaction,
  SUPPORT_TICKET_LIFECYCLE_TRANSACTION,
} from '../../interfaces/support-ticket-lifecycle-transaction.interface';
import { SupportTicketDtoMapper } from '../../mappers/support-ticket-dto.mapper';
import { ReopenSupportTicketUseCase } from '../reopen-support-ticket.use-case';

describe('ReopenSupportTicketUseCase', () => {
  const supportSlaDefaults = {
    P0: { firstResponseMinutes: 12, resolutionMinutes: 95 },
    P1: { firstResponseMinutes: 48, resolutionMinutes: 360 },
    P2: { firstResponseMinutes: 180, resolutionMinutes: 960 },
    P3: { firstResponseMinutes: 900, resolutionMinutes: 3000 },
  };

  it.each([
    [TicketPriority.P0, 95],
    [TicketPriority.P1, 360],
    [TicketPriority.P2, 960],
    [TicketPriority.P3, 3000],
  ])(
    'uses the configured %s resolution SLA while preserving the first-response deadline',
    async (priority, minutes) => {
      const ticket = SupportTicket.create({
        ticketCode: 'MRG-TKT-REOPEN',
        userId: 'user-1',
        requesterEmail: 'user@example.com',
        submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
        idempotencyKey: 'idem-reopen',
        subject: 'Reopen fixture',
        description: 'The issue recurred.',
        initialPriority: priority,
      });
      ticket.resolve({ resolutionSummary: 'Issue resolved.' });
      const firstResponseDueAt = ticket.sla.firstResponseDueAt;
      const lifecycle: ISupportTicketLifecycleTransaction = {
        async applyTransition(_ticketId, transition) {
          await transition(ticket);
          return SupportTicketDtoMapper.toLifecycleResult(ticket, null);
        },
      };
      const getSupportPolicy = jest.fn().mockResolvedValue({ supportSlaDefaults });
      const module = await Test.createTestingModule({
        providers: [
          ReopenSupportTicketUseCase,
          { provide: SUPPORT_TICKET_LIFECYCLE_TRANSACTION, useValue: lifecycle },
          { provide: SYSTEM_SETTINGS_FACADE, useValue: { getSupportPolicy } },
        ],
      }).compile();

      try {
        expect((await module.get(ReopenSupportTicketUseCase).execute('reopen-ticket')).status).toBe(TicketStatus.OPEN);
        expect(getSupportPolicy).toHaveBeenCalledTimes(1);
        expect(ticket.sla.firstResponseDueAt).toEqual(firstResponseDueAt);
        expect(ticket.sla.resolutionDueAt.getTime() - ticket.updatedAt.getTime()).toBe(minutes * 60_000);
      } finally {
        await module.close();
      }
    },
  );
});
