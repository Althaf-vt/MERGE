import { Logger } from '@nestjs/common';
import { AdminPermission, AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import {
  ADMIN_SUPPORT_ELIGIBILITY_CHANGED,
  AdminSupportEligibilityChangeReason,
  AdminSupportEligibilityChangedEvent,
} from '../../../../../shared/domain/events/admin-support-events.contract';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { CheckSupportAdminAuthorizationUseCase } from '../../../../admin/application/use-cases/admin-facade.use-cases';
import { DeactivateAdminUseCase } from '../../../../admin/application/use-cases/deactivate-admin.use-case';
import { SuspendAdminUseCase } from '../../../../admin/application/use-cases/suspend-admin.use-case';
import { UpdateAdminUseCase } from '../../../../admin/application/use-cases/update-admin.use-case';
import { AdminAggregate } from '../../../../admin/domain/entities/admin.entity';
import { AdminStatus, AdminSuspensionUnit } from '../../../../admin/domain/enums/admin.enums';
import { IAdminRepository } from '../../../../admin/domain/interfaces/admin-repository.interface';
import { IAdminSessionService } from '../../../../admin/domain/interfaces/admin-session.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportAgentWorkload } from '../../../domain/entities/support-agent-workload.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  SubmissionChannel,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketAssignmentStatus,
  TicketPriority,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import { ISupportTicketRequeueRepository } from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import { ISupportAgentWorkloadSlotCommands } from '../../../domain/interfaces/support-workload-pool-repository.interface';
import { RequeueIneligibleSupportAssignmentsUseCase } from '../../use-cases/requeue-ineligible-support-assignments.use-case';
import { AdminSupportEligibilityListener } from '../admin-support-eligibility.listener';

jest.mock('@nestjs/event-emitter', () => ({ OnEvent: () => () => undefined }));

function makeTicket(
  id: string,
  topic: SupportTopic,
  assigneeId: string,
  options: { waitingForUser?: boolean; priority?: TicketPriority } = {},
): SupportTicket {
  const base = SupportTicket.create({
    ticketCode: `MRG-TKT-${id}`,
    userId: 'user-1',
    requesterEmail: 'user@example.com',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    idempotencyKey: `idem-${id}`,
    subject: `Ticket ${id}`,
    description: 'Eligibility requeue fixture',
  });
  base.applyClassification({
    topic,
    priority: options.priority ?? TicketPriority.P2,
    slaWindow: { firstResponseMinutes: 60, resolutionMinutes: 240 },
    confidence: 0.95,
    safetyScore: 0.1,
    urgentScore: 0.1,
    severityScore: 0.1,
  });
  base.assignManual({ assigneeId, assignedBy: 'supervisor', capacityOverridden: false });
  if (options.waitingForUser) base.requestUserInformation();
  return SupportTicket.restore({ ...base.toJSON(), id });
}

describe('AdminSupportEligibilityListener & RequeueIneligibleSupportAssignmentsUseCase', () => {
  const adminId = '507f1f77bcf86cd799439011';
  const actorId = '507f1f77bcf86cd799439099';
  const session = {} as SupportTransactionSession;

  function createHarness(initialPermissions: AdminPermission[]) {
    let storedAdmin = new AdminAggregate({
      id: adminId,
      email: new EmailVO('agent@example.com'),
      fullName: 'Support Agent',
      role: AdminRole.ADMIN,
      status: AdminStatus.ACTIVE,
      permissions: initialPermissions,
      isAvailableForSupport: true,
    });
    const tickets = new Map<string, SupportTicket>();
    let activeWorkloadCount = 0;
    const publishedEvents: AdminSupportEligibilityChangedEvent[] = [];
    const drainedPools: SupportRoutingPoolKey[] = [];

    const adminRepo: jest.Mocked<IAdminRepository> = {
      findById: jest.fn<Promise<AdminAggregate | null>, [string]>(() => Promise.resolve(storedAdmin)),
      findByIds: jest.fn<Promise<AdminAggregate[]>, [string[]]>(() => Promise.resolve([storedAdmin])),
      findByEmail: jest.fn(),
      existsByRole: jest.fn(),
      findAllPaginated: jest.fn(),
      findAvailableSupportAdmins: jest.fn(),
      saveSupportAvailabilityChange: jest.fn(),
      findActiveAdmins: jest.fn(),
      create: jest.fn(),
      update: jest.fn((changed: AdminAggregate) => {
        storedAdmin = changed;
        return Promise.resolve(changed);
      }),
      delete: jest.fn(),
    };
    const sessionService: jest.Mocked<IAdminSessionService> = {
      createSession: jest.fn(),
      getSessions: jest.fn(),
      validateSession: jest.fn(),
      refreshSession: jest.fn(),
      revokeSession: jest.fn(),
      revokeAllOtherSessions: jest.fn(),
      revokeAllSessions: jest.fn().mockResolvedValue(undefined),
      getRbacSnapshot: jest.fn(),
      setRbacSnapshot: jest.fn(),
      invalidateRbacSnapshot: jest.fn().mockResolvedValue(undefined),
    };

    const checkAuth = new CheckSupportAdminAuthorizationUseCase(adminRepo);
    const ticketRepo: jest.Mocked<ISupportTicketRequeueRepository> = {
      findNonTerminalAssignedToAdmin: jest.fn((id: string) =>
        Promise.resolve(
          [...tickets.values()].filter(
            (t) =>
              t.assignment.isAssignedTo(id) && t.status !== TicketStatus.RESOLVED && t.status !== TicketStatus.CLOSED,
          ),
        ),
      ),
      findById: jest.fn((id: string) => Promise.resolve(tickets.get(id) ?? null)),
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
    };
    const releaseSlotMock = jest.fn<Promise<SupportAgentWorkload | null>, [string, SupportTransactionSession]>(() => {
      if (activeWorkloadCount <= 0) return Promise.resolve(null);
      activeWorkloadCount -= 1;
      return Promise.resolve(
        SupportAgentWorkload.restore({
          id: 'wl-1',
          adminId,
          activeCount: activeWorkloadCount,
          updatedAt: new Date(),
        }),
      );
    });
    const workloads: jest.Mocked<ISupportAgentWorkloadSlotCommands> = {
      ensureWorkloadExists: jest.fn().mockResolvedValue(undefined),
      tryReserveSlot: jest.fn(),
      releaseSlot: releaseSlotMock,
    };
    const transactions: ISupportTransactionRunner = {
      async runInTransaction(work) {
        const prevTickets = new Map([...tickets.entries()].map(([k, v]) => [k, SupportTicket.restore(v.toJSON())]));
        const prevCount = activeWorkloadCount;
        try {
          return await work(session);
        } catch (error: unknown) {
          tickets.clear();
          for (const [k, v] of prevTickets) tickets.set(k, v);
          activeWorkloadCount = prevCount;
          throw error;
        }
      },
    };
    const enqueuePoolDrain = jest.fn((poolKey: SupportRoutingPoolKey) => {
      drainedPools.push(poolKey);
      return Promise.resolve();
    });
    const requeue = new RequeueIneligibleSupportAssignmentsUseCase(
      ticketRepo,
      workloads,
      transactions,
      { isAdminAuthorizedForSupport: (query) => checkAuth.execute(query) },
      { enqueuePoolDrain },
    );
    const listener = new AdminSupportEligibilityListener(requeue);
    const publish = jest.fn(async (event: AdminSupportEligibilityChangedEvent) => {
      publishedEvents.push(event);
      await listener.handleEligibilityChanged(event);
    });

    return {
      seedTicket(ticket: SupportTicket) {
        tickets.set(ticket.id ?? '', ticket);
        if (ticket.consumesAgentCapacity()) activeWorkloadCount += 1;
      },
      getTicket: (id: string) => tickets.get(id),
      getWorkloadCount: () => activeWorkloadCount,
      setStoredAdmin: (next: AdminAggregate) => {
        storedAdmin = next;
      },
      publishedEvents,
      drainedPools,
      releaseSlotMock,
      workloads,
      ticketRepo,
      enqueuePoolDrain,
      listener,
      suspendAdmin: new SuspendAdminUseCase(adminRepo, sessionService, { publish }),
      deactivateAdmin: new DeactivateAdminUseCase(adminRepo, sessionService, { publish }),
      updateAdmin: new UpdateAdminUseCase(adminRepo, sessionService, { publish }),
    };
  }

  afterEach(() => jest.restoreAllMocks());

  it('releases only tickets whose pool permission was revoked, preserves valid ones, and preserves waiting slots', async () => {
    const h = createHarness([
      AdminPermission.SUPPORT_VIEW,
      AdminPermission.SUPPORT_MANAGE,
      AdminPermission.BILLING_VIEW,
      AdminPermission.USERS_VIEW,
    ]);
    h.seedTicket(makeTicket('bill-active', SupportTopic.BILLING_PAYMENT_FAILED, adminId));
    h.seedTicket(makeTicket('bill-wait', SupportTopic.BILLING_REFUND_OR_INVOICE, adminId, { waitingForUser: true }));
    h.seedTicket(makeTicket('acct-active', SupportTopic.ACCOUNT_LOGIN_LOCKOUT, adminId));

    expect(h.getWorkloadCount()).toBe(2);

    await h.updateAdmin.execute(adminId, {
      permissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, AdminPermission.USERS_VIEW],
    });

    expect(h.publishedEvents.map((e) => [e.eventName, e.reason])).toEqual([
      [ADMIN_SUPPORT_ELIGIBILITY_CHANGED, AdminSupportEligibilityChangeReason.PERMISSIONS_OR_ROLE_UPDATED],
    ]);
    expect(h.getTicket('bill-active')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h.getTicket('bill-wait')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h.getTicket('acct-active')?.assignment.assignedTo).toBe(adminId);
    expect(h.releaseSlotMock).toHaveBeenCalledTimes(1);
    expect(h.getWorkloadCount()).toBe(1);
    expect(h.drainedPools).toEqual([SupportRoutingPoolKey.BILLING]);
  });

  it('releases all remaining assignments including waiting tickets on suspension and deactivation', async () => {
    const h1 = createHarness([
      AdminPermission.SUPPORT_VIEW,
      AdminPermission.SUPPORT_MANAGE,
      AdminPermission.USERS_VIEW,
    ]);
    h1.seedTicket(makeTicket('acct-1', SupportTopic.ACCOUNT_LOGIN_LOCKOUT, adminId));
    h1.seedTicket(makeTicket('acct-wait', SupportTopic.ACCOUNT_LOGIN_LOCKOUT, adminId, { waitingForUser: true }));

    await h1.suspendAdmin.execute(
      adminId,
      { duration: 2, unit: AdminSuspensionUnit.DAYS, reason: 'Policy check' },
      actorId,
    );
    expect(h1.getTicket('acct-1')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h1.getTicket('acct-wait')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h1.getWorkloadCount()).toBe(0);
    expect(h1.drainedPools).toEqual([SupportRoutingPoolKey.ACCOUNT]);

    const h2 = createHarness([AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE]);
    h2.seedTicket(makeTicket('gen-1', SupportTopic.GENERAL_OTHER_INQUIRY, adminId));
    await h2.deactivateAdmin.execute(adminId, 'Offboarding', actorId);
    expect(h2.getTicket('gen-1')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h2.getWorkloadCount()).toBe(0);
    expect(h2.drainedPools).toEqual([SupportRoutingPoolKey.GENERAL]);
  });

  it('preserves valid assignments on duplicate or delayed events after permission restoration and isolates ticket/drain errors', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const h = createHarness([
      AdminPermission.SUPPORT_VIEW,
      AdminPermission.SUPPORT_MANAGE,
      AdminPermission.BILLING_VIEW,
    ]);
    h.seedTicket(makeTicket('bill-1', SupportTopic.BILLING_REFUND_OR_INVOICE, adminId));
    h.seedTicket(makeTicket('bill-2', SupportTopic.BILLING_PAYMENT_FAILED, adminId));

    // Late/duplicate event arrives after permissions were already restored: nothing released.
    await h.listener.handleEligibilityChanged({
      eventName: ADMIN_SUPPORT_ELIGIBILITY_CHANGED,
      occuredOn: new Date(),
      adminId,
      reason: AdminSupportEligibilityChangeReason.PERMISSIONS_OR_ROLE_UPDATED,
    });
    expect(h.getTicket('bill-1')?.assignment.assignedTo).toBe(adminId);
    expect(h.getWorkloadCount()).toBe(2);
    expect(h.drainedPools).toEqual([]);

    // Version conflict on first ticket rolls back its slot decrement while second ticket still releases.
    h.setStoredAdmin(
      new AdminAggregate({
        id: adminId,
        email: new EmailVO('agent@example.com'),
        fullName: 'Support Agent',
        role: AdminRole.ADMIN,
        status: AdminStatus.ACTIVE,
        permissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE],
      }),
    );
    h.ticketRepo.saveWithOptimisticLock.mockRejectedValueOnce(
      new DomainException(ErrorCode.CONFLICT, SUPPORT_ERROR_MESSAGES.TICKET_VERSION_CONFLICT),
    );
    h.enqueuePoolDrain.mockRejectedValueOnce(new Error('Redis down'));

    await h.listener.handleEligibilityChanged({
      eventName: ADMIN_SUPPORT_ELIGIBILITY_CHANGED,
      occuredOn: new Date(),
      adminId,
      reason: AdminSupportEligibilityChangeReason.PERMISSIONS_OR_ROLE_UPDATED,
    });
    expect(h.getTicket('bill-1')?.assignment.assignedTo).toBe(adminId);
    expect(h.getTicket('bill-2')?.assignment.status).toBe(TicketAssignmentStatus.UNASSIGNED);
    expect(h.getWorkloadCount()).toBe(1);
  });
});
