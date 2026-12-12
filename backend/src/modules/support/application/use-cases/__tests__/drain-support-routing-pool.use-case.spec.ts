import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';
import {
  ISupportRoutingProgressRepository,
  SUPPORT_ROUTING_PROGRESS_REPOSITORY,
  SupportRoutingScanProgress,
} from '../../../domain/interfaces/support-routing-progress.interface';
import {
  SUPPORT_TICKET_REPOSITORY,
  SupportRoutingPoolTicketPage,
} from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE,
  RoundRobinAssignmentOutcome,
} from '../../interfaces/assign-support-ticket-round-robin.use-case.interface';
import {
  DRAIN_SUPPORT_ROUTING_POOL_USE_CASE,
  IDrainSupportRoutingPoolUseCase,
} from '../../interfaces/drain-support-routing-pool.use-case.interface';
import { DrainSupportRoutingPoolUseCase } from '../drain-support-routing-pool.use-case';

function makeCandidate(id: string, createdAt = new Date('2026-12-01T10:00:00Z')): SupportTicket {
  const ticket = SupportTicket.create({
    ticketCode: `MRG-TKT-${id}`,
    userId: 'user-id',
    requesterEmail: 'requester@example.com',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    idempotencyKey: id,
    subject: 'Drain fixture',
    description: 'Candidate for round-robin routing',
    now: createdAt,
  });
  return SupportTicket.restore({ ...ticket.toJSON(), id });
}

function positionOf(ticket: SupportTicket): SupportRoutingPosition {
  return {
    effectivePriorityScore: ticket.effectivePriorityScore,
    slaBreached: ticket.sla.slaBreached,
    resolutionDueAt: ticket.sla.resolutionDueAt,
    createdAt: ticket.createdAt,
    ticketId: ticket.id ?? '',
  };
}

describe('DrainSupportRoutingPoolUseCase', () => {
  const pool = SupportRoutingPoolKey.GENERAL;
  let storedProgress: SupportRoutingScanProgress;
  const findUnassignedPageForPool = jest.fn<
    Promise<SupportRoutingPoolTicketPage>,
    [SupportRoutingPoolKey, number, SupportRoutingPosition | undefined]
  >();
  const assign = jest.fn<Promise<RoundRobinAssignmentOutcome>, [string, SupportRoutingPoolKey]>();
  const findOrInitializeByPoolKey = jest.fn<Promise<SupportRoutingScanProgress>, [SupportRoutingPoolKey]>(() =>
    Promise.resolve(storedProgress),
  );
  const progressRepo: jest.Mocked<ISupportRoutingProgressRepository> = {
    findOrInitializeByPoolKey,
    checkpointIfVersionMatches: jest.fn((poolKey, expectedVersion, position) => {
      if (storedProgress.poolKey !== poolKey || storedProgress.version !== expectedVersion) {
        return Promise.resolve(null);
      }
      storedProgress = { poolKey, position, version: expectedVersion + 1, updatedAt: new Date() };
      return Promise.resolve(storedProgress);
    }),
    resetIfVersionMatches: jest.fn((poolKey, expectedVersion) => {
      if (storedProgress.poolKey !== poolKey || storedProgress.version !== expectedVersion) {
        return Promise.resolve(null);
      }
      storedProgress = { poolKey, position: null, version: expectedVersion + 1, updatedAt: new Date() };
      return Promise.resolve(storedProgress);
    }),
  };

  let module: TestingModule;
  let useCase: IDrainSupportRoutingPoolUseCase;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      providers: [
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: { findUnassignedPageForPool } },
        { provide: SUPPORT_ROUTING_PROGRESS_REPOSITORY, useValue: progressRepo },
        { provide: ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE, useValue: { execute: assign } },
        { provide: DRAIN_SUPPORT_ROUTING_POOL_USE_CASE, useClass: DrainSupportRoutingPoolUseCase },
      ],
    }).compile();
    useCase = module.get<IDrainSupportRoutingPoolUseCase>(DRAIN_SUPPORT_ROUTING_POOL_USE_CASE);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    storedProgress = { poolKey: pool, position: null, version: 1, updatedAt: new Date() };
    findUnassignedPageForPool.mockReset();
    assign.mockReset();
  });

  afterEach(() => jest.restoreAllMocks());
  afterAll(async () => module.close());

  it('advances past a failed first page to reach healthy tickets, then resets so a later pass revisits failures', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const [f1, f2, h1] = [makeCandidate('f1'), makeCandidate('f2'), makeCandidate('h1')];

    findUnassignedPageForPool
      .mockResolvedValueOnce({ candidates: [f1, f2], nextPosition: positionOf(f2) })
      .mockResolvedValueOnce({ candidates: [h1], nextPosition: null })
      .mockResolvedValueOnce({ candidates: [f1, f2], nextPosition: null });

    assign
      .mockRejectedValueOnce(new Error('Failure 1'))
      .mockRejectedValueOnce(new Error('Failure 2'))
      .mockResolvedValueOnce(RoundRobinAssignmentOutcome.ASSIGNED)
      .mockResolvedValueOnce(RoundRobinAssignmentOutcome.ASSIGNED)
      .mockResolvedValueOnce(RoundRobinAssignmentOutcome.NOT_ROUTABLE);

    await expect(useCase.execute(pool, 2)).resolves.toEqual({
      assignedCount: 0,
      skippedCount: 0,
      failedCount: 2,
      stoppedForCapacity: false,
    });
    expect(storedProgress.position).toEqual(positionOf(f2));

    await expect(useCase.execute(pool, 2)).resolves.toEqual({
      assignedCount: 1,
      skippedCount: 0,
      failedCount: 0,
      stoppedForCapacity: false,
    });
    expect(findUnassignedPageForPool.mock.calls[1]).toEqual([pool, 2, positionOf(f2)]);
    expect(storedProgress.position).toBeNull();

    await expect(useCase.execute(pool, 2)).resolves.toEqual({
      assignedCount: 1,
      skippedCount: 1,
      failedCount: 0,
      stoppedForCapacity: false,
    });
    expect(findUnassignedPageForPool.mock.calls[2]).toEqual([pool, 2, undefined]);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('stops before consuming the blocked candidate on NO_CAPACITY and preserves unattempted work', async () => {
    const [c1, c2, c3] = [makeCandidate('c1'), makeCandidate('c2'), makeCandidate('c3')];
    findUnassignedPageForPool.mockResolvedValueOnce({ candidates: [c1, c2, c3], nextPosition: positionOf(c3) });
    assign
      .mockResolvedValueOnce(RoundRobinAssignmentOutcome.ASSIGNED)
      .mockResolvedValueOnce(RoundRobinAssignmentOutcome.NO_CAPACITY);

    await expect(useCase.execute(pool, 3)).resolves.toEqual({
      assignedCount: 1,
      skippedCount: 0,
      failedCount: 0,
      stoppedForCapacity: true,
    });
    expect(assign.mock.calls).toEqual([
      ['c1', pool],
      ['c2', pool],
    ]);
    expect(storedProgress.position).toEqual(positionOf(c1));
  });

  it('prevents a stale competing drain from overwriting newer progress', async () => {
    const [c1, c2] = [makeCandidate('c1'), makeCandidate('c2')];
    const newerPosition = positionOf(c2);
    progressRepo.findOrInitializeByPoolKey.mockResolvedValueOnce({
      poolKey: pool,
      position: null,
      version: 1,
      updatedAt: new Date(),
    });
    storedProgress = { poolKey: pool, position: newerPosition, version: 2, updatedAt: new Date() };
    findUnassignedPageForPool.mockResolvedValueOnce({ candidates: [c1], nextPosition: positionOf(c1) });
    assign.mockResolvedValueOnce(RoundRobinAssignmentOutcome.ASSIGNED);

    await expect(useCase.execute(pool, 1)).resolves.toEqual({
      assignedCount: 1,
      skippedCount: 0,
      failedCount: 0,
      stoppedForCapacity: false,
    });
    expect(storedProgress).toMatchObject({ position: newerPosition, version: 2 });
  });

  it('lets candidate-read and progress-store errors propagate to the worker', async () => {
    const storageError = new Error('Mongo unavailable');
    findOrInitializeByPoolKey.mockRejectedValueOnce(storageError);
    await expect(useCase.execute(pool, 2)).rejects.toBe(storageError);

    const readError = new Error('Cursor read failed');
    findUnassignedPageForPool.mockRejectedValueOnce(readError);
    await expect(useCase.execute(pool, 2)).rejects.toBe(readError);
  });

  it.each([0, -1, 1.5, Number.POSITIVE_INFINITY])(
    'rejects an invalid limit of %s before touching progress or tickets',
    async (limit) => {
      await expect(useCase.execute(pool, limit)).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
      expect(findOrInitializeByPoolKey).not.toHaveBeenCalled();
      expect(findUnassignedPageForPool).not.toHaveBeenCalled();
    },
  );
});
