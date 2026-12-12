import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE,
  RoundRobinAssignmentOutcome,
} from '../../interfaces/assign-support-ticket-round-robin.use-case.interface';
import {
  DRAIN_SUPPORT_ROUTING_POOL_USE_CASE,
  IDrainSupportRoutingPoolUseCase,
} from '../../interfaces/drain-support-routing-pool.use-case.interface';
import { DrainSupportRoutingPoolUseCase } from '../drain-support-routing-pool.use-case';

function makeCandidate(id: string): SupportTicket {
  const ticket = SupportTicket.create({
    ticketCode: `MRG-TKT-${id}`,
    userId: 'user-id',
    requesterEmail: 'requester@example.com',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    idempotencyKey: id,
    subject: 'Drain fixture',
    description: 'Candidate for round-robin routing',
  });
  return SupportTicket.restore({ ...ticket.toJSON(), id });
}

describe('DrainSupportRoutingPoolUseCase', () => {
  const pool = SupportRoutingPoolKey.GENERAL;
  const findUnassignedForPool = jest.fn<Promise<SupportTicket[]>, [SupportRoutingPoolKey, number]>();
  const assign = jest.fn<Promise<RoundRobinAssignmentOutcome>, [string, SupportRoutingPoolKey]>();
  let module: TestingModule;
  let useCase: IDrainSupportRoutingPoolUseCase;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      providers: [
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: { findUnassignedForPool } },
        { provide: ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE, useValue: { execute: assign } },
        { provide: DRAIN_SUPPORT_ROUTING_POOL_USE_CASE, useClass: DrainSupportRoutingPoolUseCase },
      ],
    }).compile();
    useCase = module.get<IDrainSupportRoutingPoolUseCase>(DRAIN_SUPPORT_ROUTING_POOL_USE_CASE);
  });

  beforeEach(() => {
    findUnassignedForPool.mockReset();
    assign.mockReset();
  });

  afterEach(() => jest.restoreAllMocks());
  afterAll(async () => module.close());

  it('delegates in repository order and stops at the first result with no capacity', async () => {
    findUnassignedForPool.mockResolvedValue([makeCandidate('third'), makeCandidate('first'), makeCandidate('second')]);
    assign.mockResolvedValueOnce(RoundRobinAssignmentOutcome.ASSIGNED);
    assign.mockResolvedValueOnce(RoundRobinAssignmentOutcome.NO_CAPACITY);

    await expect(useCase.execute(pool, 3)).resolves.toEqual({
      assignedCount: 1,
      skippedCount: 0,
      failedCount: 0,
      stoppedForCapacity: true,
    });
    expect(findUnassignedForPool.mock.calls).toEqual([[pool, 3]]);
    expect(assign.mock.calls).toEqual([
      ['third', pool],
      ['first', pool],
    ]);
  });

  it('moves past stale and contended tickets and isolates a failed assignment', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    findUnassignedForPool.mockResolvedValue(['stale', 'contended', 'failed', 'assigned'].map(makeCandidate));
    assign.mockResolvedValueOnce(RoundRobinAssignmentOutcome.NOT_ROUTABLE);
    assign.mockResolvedValueOnce(RoundRobinAssignmentOutcome.CONTENDED);
    assign.mockRejectedValueOnce(new Error('Temporary assignment failure'));
    assign.mockResolvedValueOnce(RoundRobinAssignmentOutcome.ASSIGNED);

    await expect(useCase.execute(pool, 4)).resolves.toEqual({
      assignedCount: 1,
      skippedCount: 2,
      failedCount: 1,
      stoppedForCapacity: false,
    });
    expect(findUnassignedForPool.mock.calls).toEqual([[pool, 4]]);
    expect(assign.mock.calls).toEqual([
      ['stale', pool],
      ['contended', pool],
      ['failed', pool],
      ['assigned', pool],
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('finishes an empty drain without attempting an assignment', async () => {
    findUnassignedForPool.mockResolvedValue([]);
    await expect(useCase.execute(pool, 2)).resolves.toEqual({
      assignedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      stoppedForCapacity: false,
    });
    expect(assign).not.toHaveBeenCalled();
  });

  it.each([0, -1, 1.5, Number.POSITIVE_INFINITY])(
    'rejects an invalid limit of %s before reading the queue',
    async (limit) => {
      await expect(useCase.execute(pool, limit)).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
      expect(findUnassignedForPool).not.toHaveBeenCalled();
    },
  );
});
