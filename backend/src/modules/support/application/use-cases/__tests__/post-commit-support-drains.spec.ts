import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DOMAIN_EVENT_PUBLISHER } from '../../../../../shared/domain/events/domain-event-publisher.interface';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SYSTEM_SETTINGS_FACADE } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportAgentWorkload } from '../../../domain/entities/support-agent-workload.entity';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, SupportRoutingPoolKey, TicketPriority } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportVersionedTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import {
  ISupportAgentWorkloadSlotCommands,
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
} from '../../../domain/interfaces/support-workload-pool-repository.interface';
import { ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB } from '../../interfaces/support-job-queue.interface';
import { SupportTicketLifecycleTransactionService } from '../../services/support-ticket-lifecycle-transaction.service';
import { AssignSupportTicketManuallyUseCase } from '../assign-support-ticket-manually.use-case';

describe('Post-commit Support drains', () => {
  const ticketId = 'fixture';
  const command = { ticketId, actorId: 'supervisor', assigneeId: 'next-owner' };
  const oldOwner = 'old-owner';
  const session = {} as SupportTransactionSession;

  async function fixture(owner?: string, waiting = false, commitError?: Error, enqueueError?: Error, resolved = false) {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-FIXTURE',
      idempotencyKey: 'fixture',
      userId: 'user-id',
      requesterEmail: 'user@example.com',
      subject: 'Fixture',
      description: 'Fixture details',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      initialPriority: TicketPriority.P0,
    });
    if (owner) ticket.assignManual({ assigneeId: owner, assignedBy: command.actorId, capacityOverridden: false });
    if (waiting) ticket.requestUserInformation();
    if (resolved) ticket.resolve({ resolutionSummary: 'Resolved' });
    let committed = false;
    const observedCommitStates: boolean[] = [];
    const releaseSlot = jest.fn().mockResolvedValue(SupportAgentWorkload.create(oldOwner));
    const enqueue = jest.fn<Promise<void>, [SupportRoutingPoolKey]>(() => {
      observedCommitStates.push(committed);
      return enqueueError ? Promise.reject(enqueueError) : Promise.resolve();
    });
    const publish = jest.fn().mockResolvedValue(undefined);
    const transactions: ISupportTransactionRunner = {
      async runInTransaction(work) {
        const result = await work(session);
        if (commitError) throw commitError;
        committed = true;
        return result;
      },
    };
    const tickets: ISupportVersionedTicketRepository = {
      findById: () => Promise.resolve(SupportTicket.restore({ ...ticket.toJSON(), id: ticketId })),
      saveWithOptimisticLock: (saved: SupportTicket) =>
        commitError ? Promise.reject(commitError) : Promise.resolve(saved),
    };
    const ensureWorkloadExists = jest.fn().mockResolvedValue(undefined);
    const tryReserveSlot = jest.fn().mockResolvedValue(SupportAgentWorkload.create(command.assigneeId));
    const workloads: ISupportAgentWorkloadSlotCommands = {
      releaseSlot,
      ensureWorkloadExists,
      tryReserveSlot,
    };
    const module = await Test.createTestingModule({
      providers: [
        AssignSupportTicketManuallyUseCase,
        SupportTicketLifecycleTransactionService,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_AGENT_WORKLOAD_REPOSITORY, useValue: workloads },
        {
          provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY,
          useValue: {
            append: (activity: SupportTicketActivity) =>
              Promise.resolve(SupportTicketActivity.restore({ ...activity.toJSON(), id: 'activity' })),
          },
        },
        { provide: SUPPORT_TRANSACTION_RUNNER, useValue: transactions },
        { provide: ADMIN_SUPPORT_FACADE, useValue: { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true) } },
        {
          provide: SYSTEM_SETTINGS_FACADE,
          useValue: { getSupportPolicy: jest.fn().mockResolvedValue({ supportMaxActiveTicketsPerAdmin: 10 }) },
        },
        { provide: ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB, useValue: { enqueuePoolDrain: enqueue } },
        { provide: DOMAIN_EVENT_PUBLISHER, useValue: { publish } },
      ],
    }).compile();
    return {
      module,
      releaseSlot,
      ensureWorkloadExists,
      tryReserveSlot,
      enqueue,
      observedCommitStates,
      publish,
      manual: module.get(AssignSupportTicketManuallyUseCase),
      lifecycle: module.get(SupportTicketLifecycleTransactionService),
    };
  }

  it('uses the committed lifecycle pool and keeps the result if the queue is unavailable', async () => {
    const deps = await fixture(oldOwner, false, undefined, new Error('Redis unavailable'));
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    try {
      await expect(
        deps.lifecycle.applyTransition(ticketId, (ticket) => ticket.resolve({ resolutionSummary: 'Resolved' })),
      ).resolves.toMatchObject({ drainPool: SupportRoutingPoolKey.SAFETY });
      expect(deps.releaseSlot).toHaveBeenCalledWith(oldOwner, session);
      expect(deps.enqueue.mock.calls).toEqual([[SupportRoutingPoolKey.SAFETY]]);
      expect(deps.observedCommitStates).toEqual([true]);
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
      await deps.module.close();
    }
  });

  it.each([
    [oldOwner, false, 1],
    [undefined, false, 0],
    [oldOwner, true, 0],
    [command.assigneeId, false, 0],
  ])('only enqueues a manual drain when a real slot was released (%s, %s)', async (owner, waiting, drainCount) => {
    const deps = await fixture(owner, waiting);
    try {
      await expect(deps.manual.execute(command)).resolves.toMatchObject({ ticketId });
      expect(deps.enqueue).toHaveBeenCalledTimes(drainCount);
      expect(deps.releaseSlot).toHaveBeenCalledTimes(drainCount);
      expect(deps.observedCommitStates).toEqual(drainCount ? [true] : []);
      if (drainCount) expect(deps.enqueue).toHaveBeenCalledWith(SupportRoutingPoolKey.SAFETY);
    } finally {
      await deps.module.close();
    }
  });

  it('schedules neither a manual nor lifecycle drain on version conflict', async () => {
    const conflict = new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT);
    const deps = await fixture(oldOwner, false, conflict);
    try {
      await expect(deps.manual.execute(command)).rejects.toBe(conflict);
      await expect(
        deps.lifecycle.applyTransition(ticketId, (ticket) => ticket.resolve({ resolutionSummary: 'Resolved' })),
      ).rejects.toBe(conflict);
      expect(deps.enqueue).not.toHaveBeenCalled();
      expect(deps.publish).not.toHaveBeenCalled();
    } finally {
      await deps.module.close();
    }
  });

  it('reattaches workload slot on reopen when eligible and leaves drain clear', async () => {
    const deps = await fixture(oldOwner, false, undefined, undefined, true);
    try {
      const result = await deps.lifecycle.applyTransition(ticketId, (ticket) => {
        ticket.reopen({ firstResponseMinutes: 10, resolutionMinutes: 30 });
      });
      expect(result.drainPool).toBeNull();
      expect(deps.ensureWorkloadExists).toHaveBeenCalledWith(oldOwner);
      expect(deps.tryReserveSlot).toHaveBeenCalledWith(oldOwner, 10, false, session);
    } finally {
      await deps.module.close();
    }
  });
});
