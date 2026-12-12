import { Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SupportSupervisorAlertCondition } from '../../../domain/enums/support-supervisor-alert.enum';
import { SubmissionChannel, SupportRoutingPoolKey, TicketPriority } from '../../../domain/enums/support.enums';
import {
  SupportSupervisorAlertDeliveryKey,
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

function fixture() {
  const empty = { candidates: [], nextCursor: null };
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
    { findPendingDeliveries, hasDelivery },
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
  });

  it('advances past a page with no aging changes and repeats from persisted state on the next run', async () => {
    const deps = fixture();
    const earlier = new Date('2026-12-10T00:00:00Z');
    const aged = ticket('age-due', earlier);
    deps.tickets.findUnassignedForAgingSweep.mockImplementation((_size, cursor) =>
      Promise.resolve(
        cursor
          ? { candidates: [aged], nextCursor: null }
          : { candidates: [ticket('not-due', now)], nextCursor: 'not-due' },
      ),
    );
    deps.enqueueSlaCheck.mockRejectedValueOnce(new Error('job lost'));

    await deps.useCase.execute(options);
    await deps.useCase.execute(options);
    expect(deps.tickets.findUnassignedForAgingSweep.mock.calls).toEqual([
      [1, undefined],
      [1, 'not-due'],
      [1, undefined],
      [1, 'not-due'],
    ]);
    expect(deps.enqueueSlaCheck.mock.calls).toEqual([['age-due'], ['age-due']]);
    expect(aged.sla.slaFlags.agedAt).toBeNull();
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

  it('rejects an unbounded page size before reading or scheduling work', async () => {
    const deps = fixture();
    await expect(deps.useCase.execute({ ...options, pageSize: 0 })).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    expect(deps.tickets.findPendingClassification).not.toHaveBeenCalled();
    expect(deps.sweep).not.toHaveBeenCalled();
  });
});
