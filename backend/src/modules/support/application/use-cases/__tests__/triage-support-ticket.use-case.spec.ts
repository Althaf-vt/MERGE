import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SYSTEM_SETTINGS_FACADE } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  ClassificationStatus,
  SubmissionChannel,
  SupportActivityType,
  SupportTopic,
  SupportRoutingPoolKey,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  SUPPORT_TRANSACTION_RUNNER,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import {
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
} from '../../interfaces/support-job-queue.interface';
import { TriageSupportTicketUseCase } from '../triage-support-ticket.use-case';

describe('TriageSupportTicketUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const session = {} as SupportTransactionSession;

  function makeTicket(): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-TRIAGE',
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'triage',
      subject: 'Payment issue',
      description: 'Payment was charged.',
    });
    ticket.markNeedsManualTriage(0.1, 0.4);
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId });
  }

  function supportPolicy() {
    return {
      supportMaxActiveTicketsPerAdmin: 10,
      supportWaitingForUserAutoResolveDays: 5,
      supportResolvedAutoCloseDays: 7,
      supportSlaDefaults: {
        P0: { firstResponseMinutes: 10, resolutionMinutes: 60 },
        P1: { firstResponseMinutes: 30, resolutionMinutes: 120 },
        P2: { firstResponseMinutes: 90, resolutionMinutes: 360 },
        P3: { firstResponseMinutes: 180, resolutionMinutes: 720 },
      },
    };
  }

  async function createFixture(ticket: SupportTicket | null = makeTicket(), failActivity = false) {
    const authorization = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true) };
    const tickets = {
      findById: jest.fn().mockResolvedValue(ticket),
      saveWithOptimisticLock: jest.fn((changed: SupportTicket) => Promise.resolve(changed)),
    };
    const activities = {
      append: jest.fn((activity: SupportTicketActivity) =>
        failActivity ? Promise.reject(new Error('activity write failed')) : Promise.resolve(activity),
      ),
    };
    const transactions = {
      runInTransaction: jest.fn((work: (tx: SupportTransactionSession) => Promise<SupportTicket>) => work(session)),
    };
    const settings = { getSupportPolicy: jest.fn().mockResolvedValue(supportPolicy()) };
    const alerts = { enqueueSupervisorAlert: jest.fn().mockResolvedValue(undefined) };
    const drains = { enqueuePoolDrain: jest.fn().mockResolvedValue(undefined) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        TriageSupportTicketUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useValue: activities },
        { provide: SUPPORT_TRANSACTION_RUNNER, useValue: transactions },
        { provide: SYSTEM_SETTINGS_FACADE, useValue: settings },
        { provide: ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB, useValue: alerts },
        { provide: ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB, useValue: drains },
      ],
    }).compile();

    return {
      useCase: moduleRef.get(TriageSupportTicketUseCase),
      authorization,
      tickets,
      activities,
      transactions,
      alerts,
      drains,
    };
  }

  it('confirms the topic and priority, applies configured SLA, and records the action atomically', async () => {
    const fixture = await createFixture();

    const result = await fixture.useCase.execute({
      ticketId,
      adminId: 'admin-1',
      topic: SupportTopic.BILLING_PAYMENT_FAILED,
      priority: TicketPriority.P1,
    });

    const [savedTicket] = fixture.tickets.saveWithOptimisticLock.mock.calls[0];
    expect(result).toMatchObject({
      classificationStatus: ClassificationStatus.CONFIRMED,
      topic: SupportTopic.BILLING_PAYMENT_FAILED,
      priority: TicketPriority.P1,
      routingPool: SupportRoutingPoolKey.BILLING,
    });
    expect(savedTicket.sla.firstResponseDueAt.getTime() - savedTicket.createdAt.getTime()).toBe(30 * 60_000);
    expect(savedTicket.sla.resolutionDueAt.getTime() - savedTicket.createdAt.getTime()).toBe(120 * 60_000);
    expect(fixture.activities.append).toHaveBeenCalledWith(
      expect.objectContaining({
        activityType: SupportActivityType.MANUAL_TRIAGE_CONFIRMED,
        actorId: 'admin-1',
      }),
      session,
    );
    expect(fixture.transactions.runInTransaction).toHaveBeenCalledTimes(1);
    expect(fixture.drains.enqueuePoolDrain).toHaveBeenCalledWith(SupportRoutingPoolKey.BILLING);
    expect(fixture.alerts.enqueueSupervisorAlert).not.toHaveBeenCalled();
  });

  it('requires safety review and queues an alert and safety-pool drain for P0 triage', async () => {
    const fixture = await createFixture();

    await fixture.useCase.execute({
      ticketId,
      adminId: 'admin-1',
      topic: SupportTopic.SAFETY_URGENT_SAFETY,
      priority: TicketPriority.P0,
    });

    expect(fixture.authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_TRIAGE, AdminPermission.SUPPORT_SAFETY_REVIEW],
    });
    expect(fixture.alerts.enqueueSupervisorAlert).toHaveBeenCalledWith(ticketId);
    expect(fixture.drains.enqueuePoolDrain).toHaveBeenCalledWith(SupportRoutingPoolKey.SAFETY);
  });

  it('rejects unauthorized and missing-ticket requests without saving', async () => {
    const unauthorized = await createFixture();
    unauthorized.authorization.isAdminAuthorizedForSupport.mockResolvedValue(false);
    await expect(
      unauthorized.useCase.execute({
        ticketId,
        adminId: 'admin-1',
        topic: SupportTopic.BILLING_PAYMENT_FAILED,
        priority: TicketPriority.P1,
      }),
    ).rejects.toMatchObject({ code: ErrorCode.FORBIDDEN });
    expect(unauthorized.tickets.saveWithOptimisticLock).not.toHaveBeenCalled();

    const missing = await createFixture(null);
    await expect(
      missing.useCase.execute({
        ticketId,
        adminId: 'admin-1',
        topic: SupportTopic.BILLING_PAYMENT_FAILED,
        priority: TicketPriority.P1,
      }),
    ).rejects.toMatchObject({ code: ErrorCode.RESOURCE_NOT_FOUND });
  });

  it('does not enqueue post-commit work when the ticket/activity transaction fails', async () => {
    const fixture = await createFixture(makeTicket(), true);

    await expect(
      fixture.useCase.execute({
        ticketId,
        adminId: 'admin-1',
        topic: SupportTopic.BILLING_PAYMENT_FAILED,
        priority: TicketPriority.P1,
      }),
    ).rejects.toThrow('activity write failed');

    expect(fixture.alerts.enqueueSupervisorAlert).not.toHaveBeenCalled();
    expect(fixture.drains.enqueuePoolDrain).not.toHaveBeenCalled();
  });
});
