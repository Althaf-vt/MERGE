import { SupportSupervisorRecipientDto } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  ClassificationStatus,
  SubmissionChannel,
  SupportActivityType,
  SupportRoutingPoolKey,
  TicketPriority,
} from '../../../domain/enums/support.enums';
import { ClassifyTicketResult } from '../../../domain/interfaces/support-classification.types';
import { ISupportSupervisorAlertOccurrenceRepository } from '../../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import {
  ISupportSupervisorAlertRecoveryReader,
  ISupportSupervisorAlertRepository,
} from '../../../domain/interfaces/support-supervisor-alert-repository.interface';
import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertOccurrenceRecord,
} from '../../../domain/interfaces/support-supervisor-alert.types';
import { ISupportTicketActivityWriter } from '../../../domain/interfaces/support-ticket-activity-repository.interface';
import { ISupportVersionedTicketRepository } from '../../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTransactionRunner,
  SupportTransactionSession,
} from '../../../domain/interfaces/support-transaction.interface';
import { SupportSupervisorAlertEligibilityService } from '../../services/support-supervisor-alert-eligibility.service';
import { CheckSupportTicketSlaUseCase } from '../check-support-ticket-sla.use-case';
import { NotifySupportSupervisorsUseCase } from '../notify-support-supervisors.use-case';
import { ProcessSupportClassificationJobUseCase } from '../process-support-classification-job.use-case';
import { ProcessSupportTicketSlaJobUseCase } from '../process-support-ticket-sla-job.use-case';

describe('Support job application operations', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const pool = SupportRoutingPoolKey.SAFETY;
  const p0: ClassifyTicketResult = {
    ticketId,
    classificationStatus: ClassificationStatus.CLASSIFIED,
    topic: null,
    category: null,
    routingPool: pool,
    roundRobinPool: pool,
    priority: TicketPriority.P0,
    isEscalated: true,
    requiresSupervisorAlert: true,
    source: null,
  };

  it('enqueues the P0 alert before requesting a drain', async () => {
    const calls: string[] = [];
    const useCase = new ProcessSupportClassificationJobUseCase(
      { execute: () => Promise.resolve(p0) },
      {
        enqueueSupervisorAlert: (id) => {
          calls.push(id);
          return Promise.resolve();
        },
      },
      {
        enqueuePoolDrain: (key) => {
          calls.push(key);
          return Promise.resolve();
        },
      },
    );
    await useCase.execute(ticketId);
    expect(calls).toEqual([ticketId, pool]);
  });

  it('still alerts on a parked P0 ticket while respecting round-robin eligibility', async () => {
    const enqueueSupervisorAlert = jest.fn().mockResolvedValue(undefined);
    const enqueuePoolDrain = jest.fn().mockResolvedValue(undefined);
    const useCase = new ProcessSupportClassificationJobUseCase(
      { execute: () => Promise.resolve({ ...p0, roundRobinPool: null }) },
      { enqueueSupervisorAlert },
      { enqueuePoolDrain },
    );
    await useCase.execute(ticketId);
    expect(enqueueSupervisorAlert).toHaveBeenCalledWith(ticketId);
    expect(enqueuePoolDrain).not.toHaveBeenCalled();
  });

  it('schedules an alert after a newly recorded SLA breach and skips aging-only results without outstanding alerts', async () => {
    const enqueueSupervisorAlert = jest.fn().mockResolvedValue(undefined);
    const hasOutstandingAlerts = jest.fn().mockResolvedValue(false);
    const execute = jest
      .fn()
      .mockResolvedValueOnce({
        ticketId,
        firstResponseBreached: false,
        resolutionBreached: true,
        priorityAged: true,
        version: 1,
      })
      .mockResolvedValueOnce({
        ticketId,
        firstResponseBreached: false,
        resolutionBreached: false,
        priorityAged: true,
        version: 1,
      });
    const useCase = new ProcessSupportTicketSlaJobUseCase(
      { execute },
      { hasOutstandingAlerts },
      { enqueueSupervisorAlert },
    );
    await useCase.execute(ticketId);
    await useCase.execute(ticketId);
    expect(enqueueSupervisorAlert.mock.calls).toEqual([[ticketId]]);
    expect(hasOutstandingAlerts).toHaveBeenCalledTimes(1);
  });

  it('retries alert enqueue after queue failure even when reopened before retry, and skips acknowledged or ineligible recipients', async () => {
    const createdAt = new Date('2026-12-01T00:00:00Z');
    const session = {} as SupportTransactionSession;
    const base = SupportTicket.create({
      ticketCode: 'MRG-TKT-RETRY',
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'retry-sla',
      subject: 'Retry SLA fixture',
      description: 'Verify SLA handoff retry after reopen.',
      initialPriority: TicketPriority.P2,
      now: createdAt,
    });
    base.recordFirstPublicAdminReply(createdAt);
    let stored = SupportTicket.restore({ ...base.toJSON(), id: ticketId }).toJSON();
    const activities: SupportTicketActivity[] = [];
    const occurrences = new Map<string, SupportSupervisorAlertOccurrenceRecord>();
    const deliveries = new Map<string, { key: SupportSupervisorAlertDeliveryKey; acknowledged: boolean }>();
    const deliveryKeyId = (key: SupportSupervisorAlertDeliveryKey) =>
      `${key.ticketId}:${key.condition}:${key.episodeKey}:${key.recipientAdminId}`;

    const ticketRepo: ISupportVersionedTicketRepository = {
      findById: () => Promise.resolve(SupportTicket.restore(stored)),
      saveWithOptimisticLock: (changed, expectedVersion) => {
        const next = SupportTicket.restore({ ...changed.toJSON(), version: expectedVersion + 1 });
        stored = next.toJSON();
        return Promise.resolve(next);
      },
    };
    const activityRepo: ISupportTicketActivityWriter = {
      append: (activity) => {
        activities.push(activity);
        return Promise.resolve(activity);
      },
    };
    const occurrenceRepo: ISupportSupervisorAlertOccurrenceRepository = {
      recordOccurrence: (key, recordedAt) => {
        const id = `${key.ticketId}:${key.condition}:${key.episodeKey}`;
        if (!occurrences.has(id)) occurrences.set(id, { id, ...key, recordedAt });
        return Promise.resolve();
      },
      findByTicketId: (id) => Promise.resolve([...occurrences.values()].filter((o) => o.ticketId === id)),
      findOccurrencesPage: jest.fn(),
    };
    const deliveryRepo: ISupportSupervisorAlertRepository & ISupportSupervisorAlertRecoveryReader = {
      ensureDelivery: (key) => {
        const id = deliveryKeyId(key);
        if (!deliveries.has(id)) deliveries.set(id, { key, acknowledged: false });
        return Promise.resolve();
      },
      hasDelivery: (key) => Promise.resolve(deliveries.has(deliveryKeyId(key))),
      hasOutstandingDelivery: (key) => {
        const record = deliveries.get(deliveryKeyId(key));
        return Promise.resolve(!record || !record.acknowledged);
      },
      findPendingDeliveries: ({ ticketId: id }) =>
        Promise.resolve({
          deliveries: [...deliveries.entries()]
            .filter(([, value]) => value.key.ticketId === id && !value.acknowledged)
            .map(([recordId, value]) => ({ id: recordId, ...value.key })),
          nextCursor: null,
        }),
      claimDelivery: () => Promise.resolve('claim-token'),
      acknowledgeDelivery: (key) => {
        const record = deliveries.get(deliveryKeyId(key));
        if (!record) return Promise.resolve(false);
        record.acknowledged = true;
        return Promise.resolve(true);
      },
    };
    const transactions: ISupportTransactionRunner = { runInTransaction: (work) => work(session) };

    const supervisor: SupportSupervisorRecipientDto = { id: 'sup-1', email: 'sup1@example.com' };
    const getSupportSupervisorRecipients = jest
      .fn<Promise<SupportSupervisorRecipientDto[]>, [boolean]>()
      .mockResolvedValue([supervisor]);
    const sendSupportSupervisorAlertEmail = jest.fn<Promise<void>, [string, string]>().mockResolvedValue(undefined);
    const enqueueSupervisorAlert = jest
      .fn<Promise<void>, [string]>()
      .mockRejectedValueOnce(new Error('Redis down'))
      .mockResolvedValue(undefined);

    const checkSla = new CheckSupportTicketSlaUseCase(ticketRepo, activityRepo, occurrenceRepo, transactions);
    const eligibility = new SupportSupervisorAlertEligibilityService(ticketRepo, occurrenceRepo, deliveryRepo, {
      getSupportSupervisorRecipients,
    });
    const slaJob = new ProcessSupportTicketSlaJobUseCase(checkSla, eligibility, { enqueueSupervisorAlert });
    const notify = new NotifySupportSupervisorsUseCase(
      ticketRepo,
      occurrenceRepo,
      deliveryRepo,
      { getSupportSupervisorRecipients },
      { sendSupportSupervisorAlertEmail },
    );

    jest.useFakeTimers({ now: SupportTicket.restore(stored).sla.resolutionDueAt });
    try {
      await expect(slaJob.execute(ticketId)).rejects.toThrow('Redis down');
      expect(activities.filter((a) => a.activityType === SupportActivityType.SLA_BREACHED)).toHaveLength(1);

      // Reopen before the SLA job retries: clears resolutionBreached flag on the aggregate.
      const breached = SupportTicket.restore(stored);
      const originalDueAt = breached.sla.resolutionDueAt;
      breached.resolve({ resolutionSummary: 'Resolved', now: originalDueAt });
      breached.reopen({ firstResponseMinutes: 10, resolutionMinutes: 30 }, originalDueAt);
      stored = breached.toJSON();

      await slaJob.execute(ticketId);
      expect(enqueueSupervisorAlert).toHaveBeenCalledTimes(2);
      expect(activities.filter((a) => a.activityType === SupportActivityType.SLA_BREACHED)).toHaveLength(1);

      // Notify runs and delivers the original episode; subsequent retry does NOT requeue acknowledged recipients.
      await notify.execute(ticketId, { pendingPageSize: 10, claimDurationMs: 60_000 });
      expect(sendSupportSupervisorAlertEmail.mock.calls).toEqual([[supervisor.email, 'MRG-TKT-RETRY']]);

      await slaJob.execute(ticketId);
      expect(enqueueSupervisorAlert).toHaveBeenCalledTimes(2);

      // Ineligible (no live recipients) must not enqueue or send.
      deliveries.clear();
      getSupportSupervisorRecipients.mockResolvedValue([]);
      await slaJob.execute(ticketId);
      expect(enqueueSupervisorAlert).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});
