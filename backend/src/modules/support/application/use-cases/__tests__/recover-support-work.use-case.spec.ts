import { Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SupportSupervisorAlertCondition } from '../../../domain/enums/support-supervisor-alert.enum';
import { SubmissionChannel, SupportRoutingPoolKey, TicketPriority } from '../../../domain/enums/support.enums';
import {
  ISupportRecoveryProgressRepository,
  SupportRecoveryCursors,
  SupportRecoveryLeaseState,
} from '../../../domain/interfaces/support-recovery-progress.interface';
import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertOccurrencePage,
  SupportSupervisorAlertPendingPage,
  SupportSupervisorAlertPendingQuery,
} from '../../../domain/interfaces/support-supervisor-alert.types';
import {
  SupportTicketDatedCursor,
  SupportTicketDatedPage,
  SupportTicketIdPage,
} from '../../../domain/interfaces/support-ticket-repository.interface';
import { RecoverSupportWorkUseCase } from '../recover-support-work.use-case';

function ticket(id: string, createdAt: Date, priority: TicketPriority = TicketPriority.P2): SupportTicket {
  const snapshot = SupportTicket.create({
    ticketCode: `MRG-TKT-${id}`,
    userId: 'requester',
    requesterEmail: 'requester@example.com',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    idempotencyKey: id,
    subject: 'Recovery fixture',
    description: 'Queue replay',
    now: createdAt,
    initialPriority: priority,
  }).toJSON();
  return SupportTicket.restore({ ...snapshot, id });
}

function emptyCursors(): SupportRecoveryCursors {
  return {
    classification: null,
    firstResponseSla: null,
    resolutionSla: null,
    aging: null,
    storedOccurrences: null,
    legacyAlertConditions: null,
    pendingDeliveries: null,
  };
}

function fixture() {
  const empty = { candidates: [], nextCursor: null };
  let cursors: SupportRecoveryCursors = emptyCursors();
  let activeOwner: string | null = null;

  const tickets = {
    findPendingClassification: jest
      .fn<Promise<SupportTicketDatedPage>, [number, SupportTicketDatedCursor?]>()
      .mockResolvedValue(empty),
    findDueForFirstResponseBreach: jest
      .fn<Promise<SupportTicketDatedPage>, [Date, number, SupportTicketDatedCursor?]>()
      .mockResolvedValue(empty),
    findDueForResolutionBreach: jest
      .fn<Promise<SupportTicketDatedPage>, [Date, number, SupportTicketDatedCursor?]>()
      .mockResolvedValue(empty),
    findUnassignedForAgingSweep: jest.fn<Promise<SupportTicketIdPage>, [number, string?]>().mockResolvedValue(empty),
    findSupervisorAlertRecoveryCandidates: jest
      .fn<Promise<SupportTicketIdPage>, [number, string?]>()
      .mockResolvedValue(empty),
  };
  const findPendingDeliveries = jest
    .fn<Promise<SupportSupervisorAlertPendingPage>, [SupportSupervisorAlertPendingQuery]>()
    .mockResolvedValue({ deliveries: [], nextCursor: null });
  const hasDelivery = jest.fn<Promise<boolean>, [SupportSupervisorAlertDeliveryKey]>().mockResolvedValue(false);
  const findOccurrencesPage = jest
    .fn<Promise<SupportSupervisorAlertOccurrencePage>, [number, string?]>()
    .mockResolvedValue({ occurrences: [], nextCursor: null });
  const hasOutstandingAlerts = jest.fn<Promise<boolean>, [string]>().mockResolvedValue(false);
  const progress: jest.Mocked<ISupportRecoveryProgressRepository> = {
    tryAcquireLease: jest.fn((now: Date, leaseDurationMs: number): Promise<SupportRecoveryLeaseState | null> => {
      if (activeOwner) return Promise.resolve(null);
      activeOwner = 'owner-1';
      return Promise.resolve({
        ownerToken: activeOwner,
        leaseExpiresAt: new Date(now.getTime() + leaseDurationMs),
        cursors: { ...cursors },
      });
    }),
    renewLease: jest.fn((ownerToken: string, now: Date, leaseDurationMs: number) =>
      Promise.resolve(ownerToken === activeOwner ? new Date(now.getTime() + leaseDurationMs) : null),
    ),
    checkpointCursor: jest.fn((ownerToken, _now, update) => {
      if (ownerToken !== activeOwner) return Promise.resolve(false);
      cursors = { ...cursors, [update.source]: update.cursor };
      return Promise.resolve(true);
    }),
    releaseLease: jest.fn<Promise<boolean>, [string, Date]>((ownerToken) => {
      if (ownerToken !== activeOwner) return Promise.resolve(false);
      activeOwner = null;
      return Promise.resolve(true);
    }),
  };

  const recipients = [{ id: 'admin', email: 'supervisor@example.com' }];
  const admins = {
    getSupportSupervisorRecipients: jest.fn<Promise<typeof recipients>, [boolean]>().mockResolvedValue(recipients),
  };
  const enqueueClassification = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);
  const enqueuePoolDrain = jest.fn<Promise<void>, [SupportRoutingPoolKey]>().mockResolvedValue(undefined);
  const enqueueSlaCheck = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);
  const enqueueSupervisorAlert = jest.fn<Promise<void>, [string]>().mockResolvedValue(undefined);
  const sweep = jest
    .fn<Promise<{ resolvedCount: number; closedCount: number }>, [number]>()
    .mockResolvedValue({ resolvedCount: 0, closedCount: 0 });

  const useCase = new RecoverSupportWorkUseCase(
    tickets,
    { findPendingDeliveries, hasDelivery, hasOutstandingDelivery: jest.fn().mockResolvedValue(true) },
    { recordOccurrence: jest.fn(), findByTicketId: jest.fn(), findOccurrencesPage },
    { hasOutstandingAlerts },
    progress,
    admins,
    { enqueueClassification },
    { enqueuePoolDrain },
    { enqueueSlaCheck },
    { enqueueSupervisorAlert },
    { execute: sweep },
  );
  return {
    useCase,
    tickets,
    admins,
    findPendingDeliveries,
    hasDelivery,
    findOccurrencesPage,
    hasOutstandingAlerts,
    progress,
    getCursors: () => cursors,
    expireLease: () => {
      activeOwner = 'other-owner';
    },
    enqueueClassification,
    enqueuePoolDrain,
    enqueueSlaCheck,
    enqueueSupervisorAlert,
    sweep,
  };
}

describe('RecoverSupportWorkUseCase', () => {
  const now = new Date('2026-12-12T00:00:00Z');
  const options = {
    pageSize: 1,
    pageBudgetPerSource: 5,
    leaseDurationMs: 60_000,
    lifecycleLimitPerTransition: 2,
    poolKeys: [SupportRoutingPoolKey.SAFETY, SupportRoutingPoolKey.GENERAL],
  };

  beforeEach(() => {
    jest.useFakeTimers({ now });
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('advances beyond a failed classification enqueue and still recovers other sources', async () => {
    const deps = fixture();
    const cursor = { sortAt: now, ticketId: 'failed' };
    deps.tickets.findPendingClassification
      .mockResolvedValueOnce({ candidates: [ticket('failed', now)], nextCursor: cursor })
      .mockResolvedValueOnce({ candidates: [ticket('next', now)], nextCursor: null });
    deps.enqueueClassification.mockRejectedValueOnce(new Error('Redis unavailable for one write'));
    deps.tickets.findDueForFirstResponseBreach.mockRejectedValueOnce(new Error('read failed'));
    deps.tickets.findDueForResolutionBreach.mockResolvedValue({ candidates: [ticket('sla', now)], nextCursor: null });
    deps.enqueuePoolDrain.mockRejectedValueOnce(new Error('pool enqueue failed'));

    await deps.useCase.execute(options);
    expect(deps.tickets.findPendingClassification.mock.calls).toEqual([
      [1, undefined],
      [1, cursor],
    ]);
    expect(deps.enqueueClassification.mock.calls).toEqual([['failed'], ['next']]);
    expect(deps.enqueueSlaCheck.mock.calls).toEqual([['sla']]);
    expect(deps.enqueuePoolDrain.mock.calls).toEqual(options.poolKeys.map((poolKey) => [poolKey]));
    expect(deps.sweep).toHaveBeenCalledWith(2);
    expect(deps.getCursors().classification).toBeNull();
  });

  it('bounds each source to pageBudgetPerSource and resumes from saved checkpoint after restart', async () => {
    const deps = fixture();
    const c1 = { sortAt: now, ticketId: 't1' };
    const c2 = { sortAt: now, ticketId: 't2' };
    deps.tickets.findPendingClassification
      .mockResolvedValueOnce({ candidates: [ticket('t1', now)], nextCursor: c1 })
      .mockResolvedValueOnce({ candidates: [ticket('t2', now)], nextCursor: c2 })
      .mockResolvedValueOnce({ candidates: [ticket('t3', now)], nextCursor: null });

    await deps.useCase.execute({ ...options, pageBudgetPerSource: 2 });
    expect(deps.tickets.findPendingClassification.mock.calls).toEqual([
      [1, undefined],
      [1, c1],
    ]);
    expect(deps.getCursors().classification).toEqual(c2);

    await deps.useCase.execute({ ...options, pageBudgetPerSource: 2 });
    expect(deps.tickets.findPendingClassification.mock.calls[2]).toEqual([1, c2]);
    expect(deps.getCursors().classification).toBeNull();
    expect(deps.enqueueClassification.mock.calls).toEqual([['t1'], ['t2'], ['t3']]);
  });

  it('stops reading new pages on lease loss and preserves checkpoints on page read failure', async () => {
    const deps = fixture();
    const c1 = { sortAt: now, ticketId: 't1' };
    deps.tickets.findPendingClassification
      .mockResolvedValueOnce({ candidates: [ticket('t1', now)], nextCursor: c1 })
      .mockRejectedValueOnce(new Error('Read error on page 2'));

    await deps.useCase.execute(options);
    expect(deps.getCursors().classification).toEqual(c1);

    // Next run loses lease during renewal before reading page 2.
    deps.tickets.findDueForFirstResponseBreach.mockClear();
    deps.sweep.mockClear();
    deps.tickets.findPendingClassification.mockResolvedValueOnce({
      candidates: [ticket('t2', now)],
      nextCursor: { sortAt: now, ticketId: 't2' },
    });
    deps.progress.renewLease.mockResolvedValueOnce(new Date(now.getTime() + 60_000)).mockResolvedValueOnce(null);
    await deps.useCase.execute(options);
    expect(deps.tickets.findDueForFirstResponseBreach).not.toHaveBeenCalled();
    expect(deps.sweep).not.toHaveBeenCalled();
  });

  it('scans stored occurrences incrementally and re-schedules lost alerts using live eligibility', async () => {
    const deps = fixture();
    deps.findOccurrencesPage
      .mockResolvedValueOnce({
        occurrences: [
          {
            id: 'occ-1',
            ticketId: 'reopened-lost',
            condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH,
            episodeKey: 'initial',
            recordedAt: now,
          },
        ],
        nextCursor: 'occ-1',
      })
      .mockResolvedValueOnce({
        occurrences: [
          {
            id: 'occ-2',
            ticketId: 'already-acked',
            condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH,
            episodeKey: 'initial',
            recordedAt: now,
          },
        ],
        nextCursor: null,
      });
    deps.hasOutstandingAlerts.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    await deps.useCase.execute(options);
    expect(deps.findOccurrencesPage.mock.calls).toEqual([
      [1, undefined],
      [1, 'occ-1'],
    ]);
    expect(deps.hasOutstandingAlerts.mock.calls).toEqual([['reopened-lost'], ['already-acked']]);
    expect(deps.enqueueSupervisorAlert.mock.calls).toEqual([['reopened-lost']]);
  });

  it('recovers an unmaterialized parked P0 alert and skips a previously recorded delivery', async () => {
    const deps = fixture();
    deps.tickets.findSupervisorAlertRecoveryCandidates
      .mockResolvedValueOnce({
        candidates: [ticket('already-acknowledged', now, TicketPriority.P0)],
        nextCursor: 'already-acknowledged',
      })
      .mockResolvedValueOnce({ candidates: [ticket('parked', now, TicketPriority.P0)], nextCursor: null });
    deps.hasDelivery.mockResolvedValueOnce(true);

    await deps.useCase.execute(options);
    expect(deps.admins.getSupportSupervisorRecipients.mock.calls).toEqual([[true]]);
    expect(deps.hasDelivery.mock.calls.map(([key]) => [key.ticketId, key.condition, key.recipientAdminId])).toEqual([
      ['already-acknowledged', SupportSupervisorAlertCondition.P0_ESCALATION, 'admin'],
      ['parked', SupportSupervisorAlertCondition.P0_ESCALATION, 'admin'],
    ]);
    expect(deps.enqueueSupervisorAlert.mock.calls).toEqual([['parked']]);
  });

  it('advances the pending delivery cursor when one ticket cannot be enqueued', async () => {
    const deps = fixture();
    const delivery = {
      id: 'first-row',
      ticketId: 'failed',
      condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH,
      episodeKey: 'initial',
      recipientAdminId: 'admin',
    };
    deps.findPendingDeliveries
      .mockResolvedValueOnce({ deliveries: [delivery], nextCursor: delivery.id })
      .mockResolvedValueOnce({ deliveries: [{ ...delivery, id: 'second-row', ticketId: 'next' }], nextCursor: null });
    deps.enqueueSupervisorAlert.mockRejectedValueOnce(new Error('job enqueue failed'));

    await deps.useCase.execute(options);
    expect(deps.findPendingDeliveries.mock.calls).toEqual([
      [{ now, limit: 1, afterDeliveryId: undefined }],
      [{ now, limit: 1, afterDeliveryId: 'first-row' }],
    ]);
    expect(deps.enqueueSupervisorAlert.mock.calls).toEqual([['failed'], ['next']]);
  });

  it('rejects invalid options before acquiring a lease or reading work', async () => {
    const deps = fixture();
    await expect(deps.useCase.execute({ ...options, pageSize: 0 })).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    await expect(deps.useCase.execute({ ...options, pageBudgetPerSource: 0 })).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    expect(deps.tickets.findPendingClassification).not.toHaveBeenCalled();
    expect(deps.sweep).not.toHaveBeenCalled();
  });
});
