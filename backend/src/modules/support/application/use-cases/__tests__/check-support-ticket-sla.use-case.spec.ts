import { Test } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  SubmissionChannel,
  SupportActivityType,
  SupportSenderType,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import {
  ISupportTicketActivityWriter,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportVersionedTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import { CheckSupportTicketSlaUseCase } from '../check-support-ticket-sla.use-case';

describe('CheckSupportTicketSlaUseCase', () => {
  const ticketId = 'sla-ticket';
  const createdAt = new Date('2026-12-01T00:00:00Z');
  const session = {} as SupportTransactionSession;

  function createTicket() {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-SLA',
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'sla-check',
      subject: 'SLA fixture',
      description: 'Check deadlines and priority aging.',
      initialPriority: TicketPriority.P2,
      now: createdAt,
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId });
  }

  function createDependencies(ticket: SupportTicket | null) {
    let stored = ticket?.toJSON();
    let pending: SupportTicket | undefined;
    const tickets = {
      findById: jest.fn<
        ReturnType<ISupportVersionedTicketRepository['findById']>,
        Parameters<ISupportVersionedTicketRepository['findById']>
      >(() => Promise.resolve(stored ? SupportTicket.restore(stored) : null)),
      saveWithOptimisticLock: jest.fn<
        ReturnType<ISupportVersionedTicketRepository['saveWithOptimisticLock']>,
        Parameters<ISupportVersionedTicketRepository['saveWithOptimisticLock']>
      >((changed, expectedVersion) => {
        pending = SupportTicket.restore({ ...changed.toJSON(), version: expectedVersion + 1 });
        return Promise.resolve(pending);
      }),
    };
    const activities = {
      append: jest.fn<
        ReturnType<ISupportTicketActivityWriter['append']>,
        Parameters<ISupportTicketActivityWriter['append']>
      >((activity) => Promise.resolve(activity)),
    };
    function commitPendingTicket(): void {
      if (pending) stored = pending.toJSON();
    }
    const transactions: ISupportTransactionRunner = {
      async runInTransaction(work) {
        pending = undefined;
        const result = await work(session);
        commitPendingTicket();
        return result;
      },
    };
    return {
      tickets,
      activities,
      transactions,
      useCase: new CheckSupportTicketSlaUseCase(tickets, activities, transactions),
    };
  }

  it('saves once and appends exactly the new activities in the same transaction', async () => {
    const ticket = createTicket();
    const { tickets, activities, transactions } = createDependencies(ticket);
    const module = await Test.createTestingModule({
      providers: [
        CheckSupportTicketSlaUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useValue: activities },
        { provide: SUPPORT_TRANSACTION_RUNNER, useValue: transactions },
      ],
    }).compile();

    try {
      const useCase = module.get(CheckSupportTicketSlaUseCase);
      const now = ticket.sla.resolutionDueAt;
      const result = await useCase.execute(ticketId, now);
      expect(result).toEqual({
        ticketId,
        version: ticket.version + 1,
        firstResponseBreached: true,
        resolutionBreached: true,
        priorityAged: true,
      });
      expect(tickets.findById).toHaveBeenCalledWith(ticketId, session);
      expect(tickets.saveWithOptimisticLock).toHaveBeenCalledWith(expect.any(SupportTicket), ticket.version, session);
      expect(
        activities.append.mock.calls.map(([activity, activitySession]) => ({
          type: activity.activityType,
          metadata: activity.metadata,
          actor: activity.actorType,
          now: activity.createdAt,
          session: activitySession,
        })),
      ).toEqual([
        {
          type: SupportActivityType.SLA_BREACHED,
          metadata: { firstResponseBreached: true },
          actor: SupportSenderType.SYSTEM,
          now,
          session,
        },
        {
          type: SupportActivityType.SLA_BREACHED,
          metadata: { resolutionBreached: true },
          actor: SupportSenderType.SYSTEM,
          now,
          session,
        },
        { type: SupportActivityType.PRIORITY_AGED, metadata: {}, actor: SupportSenderType.SYSTEM, now, session },
      ]);
      await expect(useCase.execute(ticketId, now)).resolves.toEqual({
        ticketId,
        version: result.version,
        firstResponseBreached: false,
        resolutionBreached: false,
        priorityAged: false,
      });
      expect(tickets.saveWithOptimisticLock).toHaveBeenCalledTimes(1);
      expect(activities.append).toHaveBeenCalledTimes(3);
    } finally {
      await module.close();
    }
  });

  it('records a fresh resolution breach after reopen and preserves the first public reply', async () => {
    const ticket = createTicket();
    ticket.recordFirstPublicAdminReply(createdAt);
    const previousDueAt = ticket.sla.resolutionDueAt;
    ticket.recordSlaBreaches(previousDueAt);
    ticket.resolve({ resolutionSummary: 'Resolved', now: previousDueAt });
    ticket.reopen({ firstResponseMinutes: 10, resolutionMinutes: 30 }, previousDueAt);
    const { useCase, tickets, activities } = createDependencies(ticket);

    await expect(useCase.execute(ticketId, ticket.sla.resolutionDueAt)).resolves.toMatchObject({
      firstResponseBreached: false,
      resolutionBreached: true,
      priorityAged: true,
    });
    const [saved] = tickets.saveWithOptimisticLock.mock.calls[0];
    expect(saved.sla.firstRespondedAt).toEqual(createdAt);
    expect(activities.append.mock.calls.map(([activity]) => activity.metadata)).toEqual([
      { resolutionBreached: true },
      {},
    ]);
  });

  it('leaves an early ticket untouched and rejects a missing ticket', async () => {
    const ticket = createTicket();
    const { useCase, tickets, activities } = createDependencies(ticket);
    await expect(useCase.execute(ticketId, createdAt)).resolves.toMatchObject({ version: ticket.version });
    expect(tickets.saveWithOptimisticLock).not.toHaveBeenCalled();
    expect(activities.append).not.toHaveBeenCalled();
    await expect(createDependencies(null).useCase.execute(ticketId, createdAt)).rejects.toMatchObject({
      code: ErrorCode.RESOURCE_NOT_FOUND,
    });
  });

  it('propagates version conflicts before attempting any activity write', async () => {
    const ticket = createTicket();
    const { useCase, tickets, activities } = createDependencies(ticket);
    const conflict = new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT);
    tickets.saveWithOptimisticLock.mockRejectedValueOnce(conflict);
    await expect(useCase.execute(ticketId, ticket.sla.resolutionDueAt)).rejects.toBe(conflict);
    expect(activities.append).not.toHaveBeenCalled();
  });

  it('propagates an activity failure so the transaction aborts and the job can retry', async () => {
    const ticket = createTicket();
    const { useCase, activities } = createDependencies(ticket);
    const failure = new Error('Activity write failed');
    activities.append.mockRejectedValueOnce(failure);
    const now = ticket.sla.resolutionDueAt;
    await expect(useCase.execute(ticketId, now)).rejects.toBe(failure);
    await expect(useCase.execute(ticketId, now)).resolves.toMatchObject({
      version: ticket.version + 1,
      firstResponseBreached: true,
      resolutionBreached: true,
      priorityAged: true,
    });
  });
});
