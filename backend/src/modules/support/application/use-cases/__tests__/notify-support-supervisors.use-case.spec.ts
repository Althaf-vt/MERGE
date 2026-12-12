import { SupportSupervisorRecipientDto } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SupportSupervisorAlertCondition } from '../../../domain/enums/support-supervisor-alert.enum';
import { SubmissionChannel, TicketPriority } from '../../../domain/enums/support.enums';
import { ISupportSupervisorAlertOccurrenceRepository } from '../../../domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import { ISupportSupervisorAlertRepository } from '../../../domain/interfaces/support-supervisor-alert-repository.interface';
import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertOccurrenceRecord,
  SupportSupervisorAlertPendingDelivery,
} from '../../../domain/interfaces/support-supervisor-alert.types';
import { NotifySupportSupervisorsUseCase } from '../notify-support-supervisors.use-case';

interface FakeDelivery {
  delivery: SupportSupervisorAlertPendingDelivery;
  expiresAt: Date | null;
  token: string | null;
  acknowledged: boolean;
}

function createDeliveryStore(): ISupportSupervisorAlertRepository {
  const records = new Map<string, FakeDelivery>();
  let tokenSequence = 0;
  function identity(key: SupportSupervisorAlertDeliveryKey): string {
    return JSON.stringify([key.ticketId, key.condition, key.episodeKey, key.recipientAdminId]);
  }
  return {
    ensureDelivery(key) {
      const id = identity(key);
      if (!records.has(id)) {
        records.set(id, { delivery: { ...key, id }, expiresAt: null, token: null, acknowledged: false });
      }
      return Promise.resolve();
    },
    findPendingDeliveries({ now, ticketId, afterDeliveryId, limit }) {
      const deliveries = [...records.values()]
        .filter(
          ({ delivery, expiresAt, acknowledged }) =>
            delivery.ticketId === ticketId &&
            !acknowledged &&
            (!expiresAt || expiresAt <= now) &&
            (!afterDeliveryId || delivery.id > afterDeliveryId),
        )
        .map(({ delivery }) => delivery)
        .sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0))
        .slice(0, limit);
      return Promise.resolve({
        deliveries,
        nextCursor: deliveries.length === limit ? (deliveries.at(-1)?.id ?? null) : null,
      });
    },
    claimDelivery(key, now, claimExpiresAt) {
      const record = records.get(identity(key));
      if (!record || record.acknowledged || (record.expiresAt && record.expiresAt > now)) return Promise.resolve(null);
      record.expiresAt = claimExpiresAt;
      record.token = String(++tokenSequence);
      return Promise.resolve(record.token);
    },
    acknowledgeDelivery(key, claimToken) {
      const record = records.get(identity(key));
      if (!record || record.acknowledged || record.token !== claimToken) return Promise.resolve(false);
      record.acknowledged = true;
      return Promise.resolve(true);
    },
  };
}

describe('NotifySupportSupervisorsUseCase', () => {
  const ticketId = 'ticket-1';
  const ticketCode = 'MRG-TKT-ALERT';
  const startAt = new Date('2026-12-01T00:00:00Z');
  const options = { pendingPageSize: 1, claimDurationMs: 60_000 };
  const primary = { id: 'primary', email: 'primary@example.com' };
  const secondary = { id: 'secondary', email: 'secondary@example.com' };

  beforeEach(() => {
    jest.useFakeTimers({ now: startAt });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  function createFixture(priority: TicketPriority = TicketPriority.P0) {
    const ticket = SupportTicket.restore({
      ...SupportTicket.create({
        ticketCode,
        userId: 'requester-id',
        requesterEmail: 'private@example.com',
        submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
        idempotencyKey: 'alert-fixture',
        subject: 'Private subject',
        description: 'Private details',
        initialPriority: priority,
        now: startAt,
      }).toJSON(),
      id: ticketId,
    });
    const deliveries = createDeliveryStore();
    const findByTicketId = jest.fn<Promise<SupportSupervisorAlertOccurrenceRecord[]>, [string]>().mockResolvedValue([]);
    const occurrences: ISupportSupervisorAlertOccurrenceRepository = {
      recordOccurrence: jest.fn(),
      findByTicketId,
      findOccurrencesPage: jest.fn(),
    };
    const getSupportSupervisorRecipients = jest
      .fn<Promise<SupportSupervisorRecipientDto[]>, [boolean]>()
      .mockResolvedValue([primary]);
    const sendSupportSupervisorAlertEmail = jest.fn<Promise<void>, [string, string]>().mockResolvedValue(undefined);
    const useCase = new NotifySupportSupervisorsUseCase(
      { findById: () => Promise.resolve(ticket) },
      occurrences,
      deliveries,
      { getSupportSupervisorRecipients },
      { sendSupportSupervisorAlertEmail },
    );
    return {
      useCase,
      ticket,
      deliveries,
      findByTicketId,
      getSupportSupervisorRecipients,
      sendSupportSupervisorAlertEmail,
    };
  }

  it('sends an unassigned P0 before any SLA breach and deduplicates concurrent jobs', async () => {
    const { useCase, ticket, getSupportSupervisorRecipients, sendSupportSupervisorAlertEmail } = createFixture();
    expect(ticket.assignment.isAssigned()).toBe(false);
    expect(ticket.sla.slaFlags.firstResponseBreachedAt).toBeNull();

    await Promise.all([useCase.execute(ticketId, options), useCase.execute(ticketId, options)]);
    await useCase.execute(ticketId, options);
    expect(getSupportSupervisorRecipients).toHaveBeenCalledWith(true);
    expect(sendSupportSupervisorAlertEmail.mock.calls).toEqual([[primary.email, ticketCode]]);
  });

  it('continues after an SMTP failure and retries just the unacknowledged delivery after expiry', async () => {
    const { useCase, getSupportSupervisorRecipients, sendSupportSupervisorAlertEmail, deliveries } = createFixture();
    getSupportSupervisorRecipients.mockResolvedValue([primary, secondary]);
    const smtpError = new Error('SMTP unavailable');
    sendSupportSupervisorAlertEmail.mockRejectedValueOnce(smtpError);

    await expect(useCase.execute(ticketId, options)).rejects.toBe(smtpError);
    expect(sendSupportSupervisorAlertEmail.mock.calls).toEqual([
      [primary.email, ticketCode],
      [secondary.email, ticketCode],
    ]);
    await useCase.execute(ticketId, options);
    expect(sendSupportSupervisorAlertEmail).toHaveBeenCalledTimes(2);

    jest.advanceTimersByTime(options.claimDurationMs);
    await useCase.execute(ticketId, options);
    expect(sendSupportSupervisorAlertEmail.mock.calls).toEqual([
      [primary.email, ticketCode],
      [secondary.email, ticketCode],
      [primary.email, ticketCode],
    ]);
    expect((await deliveries.findPendingDeliveries({ now: new Date(), limit: 5, ticketId })).deliveries).toEqual([]);
  });

  it('sends the resolution breach for a new episode without resending the first-response breach', async () => {
    const { useCase, ticket, getSupportSupervisorRecipients, sendSupportSupervisorAlertEmail } = createFixture(
      TicketPriority.P2,
    );
    const initialDeadline = ticket.sla.resolutionDueAt;
    ticket.recordSlaBreaches(initialDeadline);
    await useCase.execute(ticketId, options);
    expect(sendSupportSupervisorAlertEmail).toHaveBeenCalledTimes(2);

    ticket.resolve({ resolutionSummary: 'Resolved', now: initialDeadline });
    ticket.reopen({ firstResponseMinutes: 10, resolutionMinutes: 30 }, initialDeadline);
    ticket.recordSlaBreaches(ticket.sla.resolutionDueAt);
    await useCase.execute(ticketId, options);
    expect(sendSupportSupervisorAlertEmail).toHaveBeenCalledTimes(3);
    expect(getSupportSupervisorRecipients.mock.calls).toEqual([[false], [false]]);
  });

  it('checks safety authorization for an older P0 delivery even when the ticket currently has a lower priority', async () => {
    const { useCase, deliveries, getSupportSupervisorRecipients, sendSupportSupervisorAlertEmail } = createFixture(
      TicketPriority.P2,
    );
    await deliveries.ensureDelivery({
      ticketId,
      condition: SupportSupervisorAlertCondition.P0_ESCALATION,
      episodeKey: 'older-episode',
      recipientAdminId: primary.id,
    });
    getSupportSupervisorRecipients.mockResolvedValueOnce([primary]).mockResolvedValueOnce([]);

    await useCase.execute(ticketId, options);
    expect(getSupportSupervisorRecipients.mock.calls).toEqual([[false], [true]]);
    expect(sendSupportSupervisorAlertEmail).not.toHaveBeenCalled();
  });

  it('deduplicates identical stored and current occurrences, delivers prior episodes, and suppresses acknowledged ones', async () => {
    const {
      useCase,
      ticket,
      findByTicketId,
      deliveries,
      getSupportSupervisorRecipients,
      sendSupportSupervisorAlertEmail,
    } = createFixture(TicketPriority.P2);
    getSupportSupervisorRecipients.mockResolvedValue([primary, secondary]);
    const initialDeadline = ticket.sla.resolutionDueAt;
    ticket.recordSlaBreaches(initialDeadline);
    const currentOccurrences = ticket.getSupervisorAlertOccurrences();
    const firstResponseOccurrence = currentOccurrences.find(
      (occurrence) => occurrence.condition === SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH,
    )!;
    const priorResolutionOccurrence = currentOccurrences.find(
      (occurrence) => occurrence.condition === SupportSupervisorAlertCondition.RESOLUTION_BREACH,
    )!;

    // Pre-acknowledge primary's first-response delivery; reopen clears current resolution breach on the ticket.
    await deliveries.ensureDelivery({ ticketId, ...firstResponseOccurrence, recipientAdminId: primary.id });
    const claimToken = await deliveries.claimDelivery(
      { ticketId, ...firstResponseOccurrence, recipientAdminId: primary.id },
      startAt,
      new Date(startAt.getTime() + options.claimDurationMs),
    );
    await deliveries.acknowledgeDelivery(
      { ticketId, ...firstResponseOccurrence, recipientAdminId: primary.id },
      claimToken!,
      startAt,
    );
    ticket.resolve({ resolutionSummary: 'Resolved', now: initialDeadline });
    ticket.reopen({ firstResponseMinutes: 10, resolutionMinutes: 30 }, initialDeadline);

    findByTicketId.mockResolvedValue([
      { id: 'occ-1', ticketId, ...firstResponseOccurrence, recordedAt: initialDeadline },
      { id: 'occ-2', ticketId, ...priorResolutionOccurrence, recordedAt: initialDeadline },
    ]);

    await useCase.execute(ticketId, options);

    // 1 email for secondary's first-response + 2 emails for prior resolution episode (primary + secondary) = 3 total.
    expect(sendSupportSupervisorAlertEmail.mock.calls).toEqual([
      [secondary.email, ticketCode],
      [primary.email, ticketCode],
      [secondary.email, ticketCode],
    ]);
  });
});
