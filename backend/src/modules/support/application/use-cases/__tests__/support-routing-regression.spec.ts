import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { DOMAIN_EVENT_PUBLISHER } from '../../../../../shared/domain/events/domain-event-publisher.interface';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  SupportAdminAuthorizationQuery,
} from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SYSTEM_SETTINGS_FACADE } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SUPPORT_DEFAULT_SLA_MINUTES } from '../../../domain/constants/support.constants';
import { SupportAgentWorkload } from '../../../domain/entities/support-agent-workload.entity';
import { SupportRotationPool } from '../../../domain/entities/support-rotation-pool.entity';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  ClassificationStatus,
  SubmissionChannel,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketAssignmentStatus,
  TicketPriority,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import { SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY } from '../../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SUPPORT_TRANSACTION_RUNNER,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import {
  ISupportAgentWorkloadRepository,
  ISupportRotationPoolRepository,
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
  SUPPORT_ROTATION_POOL_REPOSITORY,
} from '../../../domain/interfaces/support-workload-pool-repository.interface';
import { RoundRobinAssignmentOutcome } from '../../interfaces/assign-support-ticket-round-robin.use-case.interface';
import { CLASSIFY_SUPPORT_TICKET_USE_CASE } from '../../interfaces/classify-support-ticket.use-case.interface';
import { SUPPORT_TICKET_LIFECYCLE_TRANSACTION } from '../../interfaces/support-ticket-lifecycle-transaction.interface';
import {
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
} from '../../interfaces/support-job-queue.interface';
import { SupportTicketLifecycleTransactionService } from '../../services/support-ticket-lifecycle-transaction.service';
import { AssignSupportTicketManuallyUseCase } from '../assign-support-ticket-manually.use-case';
import { AssignSupportTicketRoundRobinUseCase } from '../assign-support-ticket-round-robin.use-case';
import { CheckSupportTicketSlaUseCase } from '../check-support-ticket-sla.use-case';
import { ProcessSupportClassificationJobUseCase } from '../process-support-classification-job.use-case';
import { ReleaseSupportTicketAssignmentUseCase } from '../release-support-ticket-assignment.use-case';
import { ReopenSupportTicketUseCase } from '../reopen-support-ticket.use-case';
import { RequeueIneligibleSupportAssignmentsUseCase } from '../requeue-ineligible-support-assignments.use-case';
import { RequestSupportTicketInformationUseCase } from '../request-support-ticket-information.use-case';
import { ResolveSupportTicketUseCase } from '../resolve-support-ticket.use-case';
import { ResumeSupportTicketFromUserReplyUseCase } from '../resume-support-ticket-from-user-reply.use-case';
import { SweepSupportTicketLifecycleUseCase } from '../sweep-support-ticket-lifecycle.use-case';

describe('Support routing regression suite', () => {
  const supervisorId = 'supervisor-1';
  const agentA = 'agent-a';
  const agentB = 'agent-b';
  const session = {} as SupportTransactionSession;

  function makeClassifiedTicket(
    id: string,
    options: { priority?: TicketPriority; topic?: SupportTopic; pool?: SupportRoutingPoolKey; now?: Date } = {},
  ): SupportTicket {
    const now = options.now ?? new Date('2026-12-01T10:00:00.000Z');
    const ticket = SupportTicket.create({
      ticketCode: `MRG-TKT-${id}`,
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: `idem-${id}`,
      subject: `Ticket ${id}`,
      description: 'Regression fixture',
      now,
    });
    ticket.applyClassification({
      topic: options.topic ?? SupportTopic.BILLING_PAYMENT_FAILED,
      priority: options.priority ?? TicketPriority.P2,
      slaWindow: { firstResponseMinutes: 60, resolutionMinutes: 240 },
      confidence: 0.96,
      safetyScore: 0.1,
      urgentScore: 0.1,
      severityScore: 0.1,
      now,
    });
    const snapshot = ticket.toJSON();
    return SupportTicket.restore({
      ...snapshot,
      id,
      classification: {
        ...snapshot.classification,
        routingPool: options.pool ?? snapshot.classification.routingPool,
      },
    });
  }

  async function buildHarness(maxActive = 1) {
    const tickets = new Map<string, SupportTicket>();
    const workloads = new Map<string, SupportAgentWorkload>();
    const pools = new Map<SupportRoutingPoolKey, SupportRotationPool>();
    const drainedPools: SupportRoutingPoolKey[] = [];
    const alertsEnqueued: string[] = [];
    const publishedEvents: string[] = [];
    const occurrencesRecorded: string[] = [];
    const authorizationQueries: SupportAdminAuthorizationQuery[] = [];
    let currentCap = maxActive;
    let eligibleAdmins = [agentA];
    let allowAgentAuth = true;

    const assignAtomicallyMock = jest.fn((changed: SupportTicket, expectedVersion: number): Promise<SupportTicket> => {
      const current = tickets.get(changed.id ?? '');
      if (!current || current.version !== expectedVersion || current.assignment.isAssigned()) {
        return Promise.reject(new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT));
      }
      const saved = SupportTicket.restore({ ...changed.toJSON(), version: expectedVersion + 1 });
      tickets.set(saved.id ?? '', saved);
      return Promise.resolve(saved);
    });

    const ticketRepo: ISupportTicketRepository = {
      create: jest.fn((t: SupportTicket) => {
        const stored = SupportTicket.restore({ ...t.toJSON(), id: t.id ?? `t-${tickets.size + 1}` });
        tickets.set(stored.id ?? '', stored);
        return Promise.resolve(stored);
      }),
      findById: jest.fn((id: string) => Promise.resolve(tickets.get(id) ?? null)),
      findByTicketCode: jest.fn(),
      findByIdempotencyKey: jest.fn(),
      countActiveByUserId: jest.fn(),
      countActiveByRequesterEmail: jest.fn(),
      findUserPage: jest.fn(),
      findAdminQueuePage: jest.fn(),
      getOperationalMetrics: jest.fn(),
      findUnassignedPageForPool: jest.fn(),
      findDueForFirstResponseBreach: jest.fn(),
      findDueForResolutionBreach: jest.fn(),
      findUnassignedForAgingSweep: jest.fn(),
      findWaitingForUserAutoResolve: jest.fn((cutoff: Date, limit: number) =>
        Promise.resolve(
          [...tickets.values()]
            .filter((t) => t.status === TicketStatus.WAITING_FOR_USER && t.lastMessageAt.getTime() <= cutoff.getTime())
            .slice(0, limit),
        ),
      ),
      findResolvedForAutoClose: jest.fn((cutoff: Date, limit: number) =>
        Promise.resolve(
          [...tickets.values()]
            .filter(
              (t) =>
                t.status === TicketStatus.RESOLVED &&
                t.resolvedAt !== null &&
                t.resolvedAt.getTime() <= cutoff.getTime(),
            )
            .slice(0, limit),
        ),
      ),
      findActiveAssignedToAdmin: jest.fn(),
      findNonTerminalAssignedToAdmin: jest.fn((adminId: string) =>
        Promise.resolve(
          [...tickets.values()].filter(
            (t) =>
              t.assignment.isAssignedTo(adminId) &&
              t.status !== TicketStatus.RESOLVED &&
              t.status !== TicketStatus.CLOSED,
          ),
        ),
      ),
      findPendingClassification: jest.fn(),
      findSupervisorAlertRecoveryCandidates: jest.fn(),
      saveWithOptimisticLock: jest.fn((changed: SupportTicket, expectedVersion: number) => {
        const current = tickets.get(changed.id ?? '');
        if (!current || current.version !== expectedVersion) {
          return Promise.reject(
            new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT),
          );
        }
        const saved = SupportTicket.restore({ ...changed.toJSON(), version: expectedVersion + 1 });
        tickets.set(saved.id ?? '', saved);
        return Promise.resolve(saved);
      }),
      assignUnassignedAtomically: assignAtomicallyMock,
    };

    const workloadRepo: ISupportAgentWorkloadRepository = {
      findByAdminId: jest.fn((id: string) => Promise.resolve(workloads.get(id) ?? null)),
      findByAdminIds: jest.fn(),
      ensureWorkloadExists: jest.fn((id: string) => {
        if (!workloads.has(id)) workloads.set(id, SupportAgentWorkload.create(id));
        return Promise.resolve();
      }),
      tryReserveSlot: jest.fn((id: string, maxCapacity: number, allowOverride: boolean) => {
        const wl = workloads.get(id) ?? SupportAgentWorkload.create(id);
        if (!allowOverride && wl.activeCount >= maxCapacity) return Promise.resolve(null);
        const updated = SupportAgentWorkload.restore({
          ...wl.toJSON(),
          activeCount: wl.activeCount + 1,
          updatedAt: new Date(),
        });
        workloads.set(id, updated);
        return Promise.resolve(updated);
      }),
      releaseSlot: jest.fn((id: string) => {
        const wl = workloads.get(id);
        if (!wl || wl.activeCount <= 0) return Promise.resolve(null);
        const updated = SupportAgentWorkload.restore({
          ...wl.toJSON(),
          activeCount: wl.activeCount - 1,
          updatedAt: new Date(),
        });
        workloads.set(id, updated);
        return Promise.resolve(updated);
      }),
    };

    const poolRepo: ISupportRotationPoolRepository = {
      findOrCreateByPoolKey: jest.fn((poolKey: SupportRoutingPoolKey) => {
        const existing = pools.get(poolKey) ?? SupportRotationPool.create(poolKey);
        pools.set(poolKey, existing);
        return Promise.resolve(existing);
      }),
      advanceCursor: jest.fn((poolKey: SupportRoutingPoolKey, adminId: string) => {
        const pool = pools.get(poolKey);
        if (!pool) return Promise.reject(new Error('Missing pool'));
        pool.advanceCursor(adminId);
        return Promise.resolve(pool);
      }),
    };

    const transactions: ISupportTransactionRunner = {
      async runInTransaction(work) {
        const ticketSnap = new Map([...tickets.entries()].map(([k, v]) => [k, SupportTicket.restore(v.toJSON())]));
        const workloadSnap = new Map(
          [...workloads.entries()].map(([k, v]) => [k, SupportAgentWorkload.restore(v.toJSON())]),
        );
        try {
          return await work(session);
        } catch (error: unknown) {
          tickets.clear();
          for (const [k, v] of ticketSnap) tickets.set(k, v);
          workloads.clear();
          for (const [k, v] of workloadSnap) workloads.set(k, v);
          throw error;
        }
      },
    };

    const appendActivityMock = jest.fn((activity: SupportTicketActivity) =>
      Promise.resolve(SupportTicketActivity.restore({ ...activity.toJSON(), id: `act-${Math.random()}` })),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        AssignSupportTicketRoundRobinUseCase,
        AssignSupportTicketManuallyUseCase,
        { provide: SUPPORT_TICKET_LIFECYCLE_TRANSACTION, useClass: SupportTicketLifecycleTransactionService },
        RequestSupportTicketInformationUseCase,
        ResumeSupportTicketFromUserReplyUseCase,
        ResolveSupportTicketUseCase,
        ReopenSupportTicketUseCase,
        ReleaseSupportTicketAssignmentUseCase,
        CheckSupportTicketSlaUseCase,
        SweepSupportTicketLifecycleUseCase,
        RequeueIneligibleSupportAssignmentsUseCase,
        ProcessSupportClassificationJobUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: ticketRepo },
        { provide: SUPPORT_AGENT_WORKLOAD_REPOSITORY, useValue: workloadRepo },
        { provide: SUPPORT_ROTATION_POOL_REPOSITORY, useValue: poolRepo },
        { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useValue: { append: appendActivityMock } },
        {
          provide: SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY,
          useValue: {
            recordOccurrence: jest.fn((input: { condition: string }) => {
              occurrencesRecorded.push(input.condition);
              return Promise.resolve();
            }),
          },
        },
        { provide: SUPPORT_TRANSACTION_RUNNER, useValue: transactions },
        {
          provide: ADMIN_SUPPORT_FACADE,
          useValue: {
            getEligibleSupportAdmins: jest.fn(() => Promise.resolve(eligibleAdmins.map((id) => ({ id })))),
            isAdminAuthorizedForSupport: jest.fn((query: SupportAdminAuthorizationQuery) => {
              authorizationQueries.push(query);
              return Promise.resolve(allowAgentAuth);
            }),
          },
        },
        {
          provide: SYSTEM_SETTINGS_FACADE,
          useValue: {
            getSupportPolicy: jest.fn(() =>
              Promise.resolve({
                supportMaxActiveTicketsPerAdmin: currentCap,
                supportWaitingForUserAutoResolveDays: 5,
                supportResolvedAutoCloseDays: 7,
                supportSlaDefaults: SUPPORT_DEFAULT_SLA_MINUTES,
              }),
            ),
          },
        },
        {
          provide: DOMAIN_EVENT_PUBLISHER,
          useValue: {
            publish: jest.fn((event: { eventName: string }) => {
              publishedEvents.push(event.eventName);
              return Promise.resolve();
            }),
          },
        },
        {
          provide: ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
          useValue: {
            enqueuePoolDrain: jest.fn((poolKey: SupportRoutingPoolKey) => {
              drainedPools.push(poolKey);
              return Promise.resolve();
            }),
          },
        },
        {
          provide: ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
          useValue: {
            enqueueSupervisorAlert: jest.fn((id: string) => {
              alertsEnqueued.push(id);
              return Promise.resolve();
            }),
          },
        },
        {
          provide: CLASSIFY_SUPPORT_TICKET_USE_CASE,
          useValue: {
            execute: jest.fn((id: string) =>
              Promise.resolve({
                ticketId: id,
                classificationStatus: ClassificationStatus.CLASSIFIED,
                requiresSupervisorAlert: true,
                roundRobinPool: SupportRoutingPoolKey.SAFETY,
              }),
            ),
          },
        },
      ],
    }).compile();

    return {
      tickets,
      workloads,
      drainedPools,
      alertsEnqueued,
      publishedEvents,
      occurrencesRecorded,
      authorizationQueries,
      appendActivityMock,
      assignAtomicallyMock,
      ticketRepo,
      workloadRepo,
      setCap: (cap: number) => {
        currentCap = cap;
      },
      setEligibleAdmins: (ids: string[]) => {
        eligibleAdmins = ids;
      },
      setAuth: (value: boolean) => {
        allowAgentAuth = value;
      },
      roundRobin: moduleRef.get(AssignSupportTicketRoundRobinUseCase),
      manualAssign: moduleRef.get(AssignSupportTicketManuallyUseCase),
      requestInfo: moduleRef.get(RequestSupportTicketInformationUseCase),
      resumeReply: moduleRef.get(ResumeSupportTicketFromUserReplyUseCase),
      resolveTicket: moduleRef.get(ResolveSupportTicketUseCase),
      reopenTicket: moduleRef.get(ReopenSupportTicketUseCase),
      releaseAssignment: moduleRef.get(ReleaseSupportTicketAssignmentUseCase),
      checkSla: moduleRef.get(CheckSupportTicketSlaUseCase),
      sweepLifecycle: moduleRef.get(SweepSupportTicketLifecycleUseCase),
      requeueIneligible: moduleRef.get(RequeueIneligibleSupportAssignmentsUseCase),
      processClassification: moduleRef.get(ProcessSupportClassificationJobUseCase),
    };
  }

  afterEach(() => jest.restoreAllMocks());

  it('requires the override permission when manually assigning beyond capacity', async () => {
    const h = await buildHarness();
    h.setAuth(false);

    await expect(
      h.manualAssign.execute({
        ticketId: 'missing-ticket',
        actorId: supervisorId,
        assigneeId: agentA,
        force: true,
        reason: 'Urgent coverage',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.FORBIDDEN });

    expect(h.authorizationQueries[0]).toEqual({
      adminId: supervisorId,
      requiredPermissions: [AdminPermission.SUPPORT_ASSIGN, AdminPermission.SUPPORT_OVERRIDE],
    });
  });

  it('handles concurrent round-robin races and rolls back slot reservations on transaction conflict', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const h = await buildHarness(1);
    h.setEligibleAdmins([agentA, agentB]);
    const ticket = makeClassifiedTicket('rr-race');
    h.tickets.set('rr-race', ticket);

    // Simulate two concurrent round-robin racers on the same unassigned ticket.
    const [r1, r2] = await Promise.all([
      h.roundRobin.execute('rr-race', SupportRoutingPoolKey.BILLING),
      h.roundRobin.execute('rr-race', SupportRoutingPoolKey.BILLING),
    ]);

    expect([r1, r2]).toContain(RoundRobinAssignmentOutcome.ASSIGNED);
    expect(h.assignAtomicallyMock).toHaveBeenCalled();
    const assignedTicket = h.tickets.get('rr-race');
    expect(assignedTicket?.assignment.status).toBe(TicketAssignmentStatus.ASSIGNED);
    const assignedOwner = assignedTicket?.assignment.assignedTo ?? '';
    expect(h.workloads.get(assignedOwner)?.activeCount).toBe(1);

    // Transaction rollback on manual assignment when activity append fails inside transaction (fresh agent-c).
    const t2 = makeClassifiedTicket('tx-fail');
    h.tickets.set('tx-fail', t2);
    const beforeEvents = h.publishedEvents.length;
    const beforeDrains = h.drainedPools.length;
    h.appendActivityMock.mockRejectedValueOnce(new Error('Activity write failed'));
    await expect(
      h.manualAssign.execute({ ticketId: 'tx-fail', actorId: supervisorId, assigneeId: 'agent-c' }),
    ).rejects.toThrow('Activity write failed');
    expect(h.workloads.get('agent-c')?.activeCount ?? 0).toBe(0);
    expect(h.tickets.get('tx-fail')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h.publishedEvents.length).toBe(beforeEvents);
    expect(h.drainedPools.length).toBe(beforeDrains);
  });

  it('enforces forced capacity, manages slot transitions across waiting/resume/resolve/release, and preserves first response on reopen', async () => {
    const h = await buildHarness(1);
    const first = makeClassifiedTicket('cap-1');
    const second = makeClassifiedTicket('cap-2');
    h.tickets.set('cap-1', first);
    h.tickets.set('cap-2', second);

    await h.manualAssign.execute({ ticketId: 'cap-1', actorId: supervisorId, assigneeId: agentA });
    await expect(
      h.manualAssign.execute({ ticketId: 'cap-2', actorId: supervisorId, assigneeId: agentA }),
    ).rejects.toMatchObject({ code: ErrorCode.CONFLICT });

    // Forced capacity override pushes activeCount above cap = 1.
    await h.manualAssign.execute({
      ticketId: 'cap-2',
      actorId: supervisorId,
      assigneeId: agentA,
      force: true,
      reason: 'VIP escalation',
    });
    expect(h.workloads.get(agentA)?.activeCount).toBe(2);
    expect(h.tickets.get('cap-2')?.assignment.capacityOverridden).toBe(true);

    // Waiting for user frees one slot, keeping activeCount = 1 (still at cap = 1).
    await h.requestInfo.execute('cap-2');
    expect(h.workloads.get(agentA)?.activeCount).toBe(1);
    expect(h.tickets.get('cap-2')?.status).toBe(TicketStatus.WAITING_FOR_USER);

    // Resuming while agentA is at cap = 1 releases ownership rather than exceeding cap silently.
    await h.resumeReply.execute('cap-2');
    expect(h.tickets.get('cap-2')?.status).toBe(TicketStatus.IN_PROGRESS);
    expect(h.tickets.get('cap-2')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h.workloads.get(agentA)?.activeCount).toBe(1);

    // Resolve cap-1 frees the last slot, record first response before resolving, then reopen preserves first response & refreshes resolution SLA.
    const liveCap1 = h.tickets.get('cap-1')!;
    const answeredAt = new Date('2026-12-01T10:15:00.000Z');
    liveCap1.recordFirstPublicAdminReply(answeredAt);
    h.tickets.set('cap-1', SupportTicket.restore(liveCap1.toJSON()));
    await h.resolveTicket.execute('cap-1', 'Fixed billing invoice');
    expect(h.workloads.get(agentA)?.activeCount).toBe(0);

    await h.reopenTicket.execute('cap-1');
    const reopened = h.tickets.get('cap-1')!;
    expect(reopened.status).toBe(TicketStatus.OPEN);
    expect(reopened.sla.firstRespondedAt).toEqual(answeredAt);
    expect(reopened.sla.slaFlags.firstResponseBreachedAt).toBeNull();
    expect(reopened.sla.resolutionDueAt).not.toBeNull();
    expect(h.workloads.get(agentA)?.activeCount).toBe(1);

    await h.releaseAssignment.execute('cap-1');
    expect(h.tickets.get('cap-1')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h.workloads.get(agentA)?.activeCount).toBe(0);
    expect(h.drainedPools).toContain(SupportRoutingPoolKey.BILLING);
  });

  it('alerts supervisors for P0 ahead of capacity, enforces SLA/lifecycle cutoffs cleanly, and requeues waiting tickets without slot decrement', async () => {
    const h = await buildHarness(0);
    // P0 notification is enqueued ahead of capacity exhaustion.
    await h.processClassification.execute('p0-ticket');
    expect(h.alertsEnqueued).toEqual(['p0-ticket']);
    expect(h.drainedPools).toEqual([SupportRoutingPoolKey.SAFETY]);

    // P0 waiting ticket continues SLA breach tracking at exact cutoff.
    const p0CreatedAt = new Date('2026-12-01T10:00:00.000Z');
    const p0 = makeClassifiedTicket('p0-wait', {
      priority: TicketPriority.P0,
      topic: SupportTopic.SAFETY_URGENT_SAFETY,
      pool: SupportRoutingPoolKey.SAFETY,
      now: p0CreatedAt,
    });
    p0.assignManual({
      assigneeId: agentA,
      assignedBy: supervisorId,
      capacityOverridden: false,
      assignedAt: p0CreatedAt,
    });
    p0.requestUserInformation(p0CreatedAt);
    h.tickets.set('p0-wait', SupportTicket.restore(p0.toJSON()));
    const dueAt = p0.sla.firstResponseDueAt;
    await h.checkSla.execute('p0-wait', new Date(dueAt.getTime() - 1));
    expect(h.tickets.get('p0-wait')?.sla.slaFlags.firstResponseBreachedAt).toBeNull();
    await h.checkSla.execute('p0-wait', new Date(dueAt.getTime() + 1));
    expect(h.tickets.get('p0-wait')?.sla.slaFlags.firstResponseBreachedAt).not.toBeNull();

    // Waiting ticket eligibility requeue does NOT decrement active workload slots.
    h.workloads.set(
      agentA,
      SupportAgentWorkload.restore({ id: 'wl-a', adminId: agentA, activeCount: 1, updatedAt: new Date() }),
    );
    h.setAuth(false);
    const requeueRes = await h.requeueIneligible.execute(agentA);
    expect(requeueRes.releasedCount).toBe(1);
    expect(h.tickets.get('p0-wait')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h.workloads.get(agentA)?.activeCount).toBe(1);

    // Lifecycle sweep cutoff boundaries (5-day waiting resolve & 7-day closed) + duplicate sweep idempotency.
    h.tickets.delete('p0-wait');
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] }).setSystemTime(new Date('2026-12-12T10:00:00.000Z'));
    try {
      const almost5d = new Date('2026-12-07T10:00:00.001Z');
      const waitingTicket = makeClassifiedTicket('sweep-wait', { now: almost5d });
      waitingTicket.assignManual({
        assigneeId: agentB,
        assignedBy: supervisorId,
        capacityOverridden: false,
        assignedAt: almost5d,
      });
      waitingTicket.recordMessageActivity(almost5d);
      waitingTicket.requestUserInformation(almost5d);
      h.tickets.set('sweep-wait', SupportTicket.restore(waitingTicket.toJSON()));
      expect(await h.sweepLifecycle.execute(10)).toEqual({ resolvedCount: 0, closedCount: 0 });

      const exact5d = new Date('2026-12-07T10:00:00.000Z');
      const waitReady = makeClassifiedTicket('sweep-wait-ready', { now: exact5d });
      waitReady.assignManual({
        assigneeId: agentB,
        assignedBy: supervisorId,
        capacityOverridden: false,
        assignedAt: exact5d,
      });
      waitReady.recordMessageActivity(exact5d);
      waitReady.requestUserInformation(exact5d);
      h.tickets.set('sweep-wait-ready', SupportTicket.restore(waitReady.toJSON()));

      const closedReady = makeClassifiedTicket('sweep-close-ready');
      closedReady.assignManual({ assigneeId: agentB, assignedBy: supervisorId, capacityOverridden: false });
      closedReady.resolve({ resolutionSummary: 'Done', now: new Date('2026-12-05T10:00:00.000Z') });
      h.tickets.set('sweep-close-ready', SupportTicket.restore(closedReady.toJSON()));

      expect(await h.sweepLifecycle.execute(10)).toEqual({ resolvedCount: 1, closedCount: 1 });
      expect(await h.sweepLifecycle.execute(10)).toEqual({ resolvedCount: 0, closedCount: 0 });
    } finally {
      jest.useRealTimers();
    }
  });
});
