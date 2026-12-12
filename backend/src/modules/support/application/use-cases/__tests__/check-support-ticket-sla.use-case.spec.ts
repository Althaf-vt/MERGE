import { Test } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SupportSupervisorAlertCondition } from '../../../domain/enums/support-supervisor-alert.enum';
import {
  SubmissionChannel,
  SupportActivityType,
  SupportSenderType,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import {
  ISupportSupervisorAlertOccurrenceRepository,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY,
} from '../../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import { SupportSupervisorAlertOccurrenceKey } from '../../../domain/interfaces/support-supervisor-alert.types';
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
    const committedActivities: SupportTicketActivity[] = [];
    let pendingActivities: SupportTicketActivity[] = [];
    const committedOccurrences = new Map<string, { key: SupportSupervisorAlertOccurrenceKey; recordedAt: Date }>();
    let pendingOccurrences = new Map<string, { key: SupportSupervisorAlertOccurrenceKey; recordedAt: Date }>();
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
      >((activity) => {
        pendingActivities.push(activity);
        return Promise.resolve(activity);
      }),
    };
    const recordOccurrence = jest.fn<
      ReturnType<ISupportSupervisorAlertOccurrenceRepository['recordOccurrence']>,
      Parameters<ISupportSupervisorAlertOccurrenceRepository['recordOccurrence']>
    >((key, recordedAt) => {
      const id = `${key.ticketId}:${key.condition}:${key.episodeKey}`;
      if (!pendingOccurrences.has(id)) {
        pendingOccurrences.set(id, { key, recordedAt });
      }
      return Promise.resolve();
    });
    const occurrences: ISupportSupervisorAlertOccurrenceRepository = {
      recordOccurrence,
      findByTicketId: jest.fn(),
      findOccurrencesPage: jest.fn(),
    };
    function commitPendingState(): void {
      if (pending) stored = pending.toJSON();
      committedActivities.push(...pendingActivities);
      for (const [id, entry] of pendingOccurrences) {
        if (!committedOccurrences.has(id)) committedOccurrences.set(id, entry);
      }
    }
    const transactions: ISupportTransactionRunner = {
      async runInTransaction(work) {
        pending = undefined;
        pendingActivities = [];
        pendingOccurrences = new Map(committedOccurrences);
        const result = await work(session);
        commitPendingState();
        return result;
      },
    };
    return {
      tickets,
      activities,
      occurrences,
      recordOccurrence,
      committedActivities,
      committedOccurrences,
      getStoredTicket: () => (stored ? SupportTicket.restore(stored) : null),
      transactions,
      useCase: new CheckSupportTicketSlaUseCase(tickets, activities, occurrences, transactions),
    };
  }

  it('saves once and appends exactly the new activities in the same transaction', async () => {
    const ticket = createTicket();
    const { tickets, activities, occurrences, recordOccurrence, committedOccurrences, transactions } =
      createDependencies(ticket);
    const module = await Test.createTestingModule({
      providers: [
        CheckSupportTicketSlaUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useValue: activities },
        { provide: SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY, useValue: occurrences },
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
      expect(
        recordOccurrence.mock.calls.map(([key, recordedAt, occSession]) => ({ key, recordedAt, occSession })),
      ).toEqual([
        {
          key: {
            ticketId,
            condition: SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH,
            episodeKey: `initial:${createdAt.toISOString()}`,
          },
          recordedAt: now,
          occSession: session,
        },
        {
          key: {
            ticketId,
            condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH,
            episodeKey: `initial:${createdAt.toISOString()}`,
          },
          recordedAt: now,
          occSession: session,
        },
      ]);
      expect(committedOccurrences.size).toBe(2);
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

  it('propagates an activity or occurrence failure so the transaction aborts and the job can retry', async () => {
    const ticket = createTicket();
    const { useCase, activities, recordOccurrence, committedActivities, committedOccurrences, getStoredTicket } =
      createDependencies(ticket);
    const activityFailure = new Error('Activity write failed');
    activities.append.mockRejectedValueOnce(activityFailure);
    const now = ticket.sla.resolutionDueAt;
    await expect(useCase.execute(ticketId, now)).rejects.toBe(activityFailure);
    expect(committedActivities).toHaveLength(0);
    expect(committedOccurrences.size).toBe(0);
    expect(getStoredTicket()?.version).toBe(ticket.version);

    const occurrenceFailure = new Error('Occurrence write failed');
    recordOccurrence.mockRejectedValueOnce(occurrenceFailure);
    await expect(useCase.execute(ticketId, now)).rejects.toBe(occurrenceFailure);
    expect(committedActivities).toHaveLength(0);
    expect(committedOccurrences.size).toBe(0);
    expect(getStoredTicket()?.version).toBe(ticket.version);

    await expect(useCase.execute(ticketId, now)).resolves.toMatchObject({
      version: ticket.version + 1,
      firstResponseBreached: true,
      resolutionBreached: true,
      priorityAged: true,
    });
    expect(committedOccurrences.size).toBe(2);
  });

  it('retains earlier resolution occurrence alongside a new reopened resolution episode', async () => {
    const ticket = createTicket();
    ticket.recordFirstPublicAdminReply(createdAt);
    const firstDeadline = ticket.sla.resolutionDueAt;
    const { useCase, committedOccurrences, getStoredTicket } = createDependencies(ticket);

    await useCase.execute(ticketId, firstDeadline);
    const reopened = getStoredTicket()!;
    reopened.resolve({ resolutionSummary: 'Resolved', now: firstDeadline });
    reopened.reopen({ firstResponseMinutes: 10, resolutionMinutes: 30 }, firstDeadline);
    const reopenedDeps = createDependencies(reopened);
    for (const [id, entry] of committedOccurrences) {
      reopenedDeps.committedOccurrences.set(id, entry);
    }

    await reopenedDeps.useCase.execute(ticketId, reopened.sla.resolutionDueAt);
    expect(reopenedDeps.committedOccurrences.size).toBe(2);
    expect([...reopenedDeps.committedOccurrences.values()].map((entry) => entry.key.episodeKey)).toEqual([
      `initial:${createdAt.toISOString()}`,
      `reopened:${firstDeadline.toISOString()}`,
    ]);
  });
});
