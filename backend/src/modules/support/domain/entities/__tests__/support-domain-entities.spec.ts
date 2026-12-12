import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../constants/support-error-messages.constant';
import { SupportSupervisorAlertCondition } from '../../enums/support-supervisor-alert.enum';
import {
  AttachmentScanStatus,
  ClassificationStatus,
  SubmissionChannel,
  SupportMessageVisibility,
  SupportRoutingPoolKey,
  SupportSenderType,
  SupportTopic,
  TicketAssignmentMethod,
  TicketAssignmentStatus,
  TicketPriority,
  TicketStatus,
} from '../../enums/support.enums';
import { TicketAssignmentVO } from '../../value-objects/ticket-assignment.vo';
import { SupportAgentWorkload } from '../support-agent-workload.entity';
import { SupportMessage } from '../support-message.entity';
import { SupportRotationPool } from '../support-rotation-pool.entity';
import { SupportTicket } from '../support-ticket.entity';

function createBaseTicket(priority: TicketPriority = TicketPriority.P3, now: Date = new Date('2026-12-09T00:00:00Z')) {
  return SupportTicket.create({
    ticketCode: 'MRG-TKT-20261209-1001',
    userId: 'user-1',
    requesterEmail: 'user@example.com',
    submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
    idempotencyKey: 'idem-ticket-1',
    subject: 'Cannot view invoice',
    description: 'My invoice PDF fails to load from billing history.',
    initialPriority: priority,
    now,
  });
}

describe('Support domain entities and value objects', () => {
  describe('Support supervisor alert occurrences', () => {
    it('keeps escalation, first-response breach, and resolution breach independent', () => {
      expect(createBaseTicket().getSupervisorAlertOccurrences()).toEqual([]);
      const ticket = createBaseTicket(TicketPriority.P0);
      const initialEpisode = `initial:${ticket.createdAt.toISOString()}`;
      expect(ticket.getSupervisorAlertOccurrences()).toEqual([
        { condition: SupportSupervisorAlertCondition.P0_ESCALATION, episodeKey: initialEpisode },
      ]);

      ticket.recordSlaBreaches(ticket.sla.firstResponseDueAt);
      expect(ticket.getSupervisorAlertOccurrences()).toEqual([
        { condition: SupportSupervisorAlertCondition.P0_ESCALATION, episodeKey: initialEpisode },
        { condition: SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH, episodeKey: initialEpisode },
      ]);

      ticket.recordSlaBreaches(ticket.sla.resolutionDueAt);
      expect(ticket.getSupervisorAlertOccurrences()).toEqual([
        { condition: SupportSupervisorAlertCondition.P0_ESCALATION, episodeKey: initialEpisode },
        { condition: SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH, episodeKey: initialEpisode },
        { condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH, episodeKey: initialEpisode },
      ]);
    });

    it('keeps first-response identity stable and starts a new resolution episode on reopen', () => {
      const ticket = createBaseTicket();
      const reopenedAt = ticket.sla.resolutionDueAt;
      ticket.recordSlaBreaches(reopenedAt);
      const [firstResponse, resolution] = ticket.getSupervisorAlertOccurrences();

      ticket.resolve({ resolutionSummary: 'Resolved', now: reopenedAt });
      ticket.reopen({ firstResponseMinutes: 10, resolutionMinutes: 30 }, reopenedAt);
      expect(ticket.getSupervisorAlertOccurrences()).toEqual([firstResponse]);

      ticket.recordSlaBreaches(ticket.sla.resolutionDueAt);
      const restored = SupportTicket.restore(ticket.toJSON());
      expect(restored.getSupervisorAlertOccurrences()).toEqual([
        firstResponse,
        {
          condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH,
          episodeKey: `reopened:${reopenedAt.toISOString()}`,
        },
      ]);
      expect(restored.getSupervisorAlertOccurrences()[1].episodeKey).not.toBe(resolution.episodeKey);
    });
  });

  describe('TicketAssignmentVO', () => {
    it('enforces unassigned -> round-robin -> manual -> release transitions', () => {
      const unassigned = TicketAssignmentVO.unassigned();
      expect(unassigned.isAssigned()).toBe(false);

      const rrAssigned = unassigned.assignRoundRobin('admin-1');
      expect(rrAssigned.status).toBe(TicketAssignmentStatus.ASSIGNED);
      expect(rrAssigned.assignmentMethod).toBe(TicketAssignmentMethod.ROUND_ROBIN);
      expect(() => rrAssigned.assignRoundRobin('admin-2')).toThrow(DomainException);

      const manualReassigned = rrAssigned.assignManual({
        assigneeId: 'admin-2',
        assignedBy: 'supervisor-1',
        capacityOverridden: true,
        reason: '  Cover the safety queue  ',
      });
      expect(manualReassigned.isAssignedTo('admin-2')).toBe(true);
      expect(manualReassigned.capacityOverridden).toBe(true);
      expect(TicketAssignmentVO.fromSnapshot(manualReassigned.toJSON()).equals(manualReassigned)).toBe(true);

      const released = manualReassigned.release();
      expect(released.isAssigned()).toBe(false);
      expect(() => released.release()).toThrow(DomainException);
    });

    it.each([undefined, null, ' \t\n '])('rejects a capacity override with reason %p', (reason) => {
      const { CAPACITY_OVERRIDE_REASON_REQUIRED } = SUPPORT_ERROR_MESSAGES;
      const params = { assigneeId: 'admin-1', assignedBy: 'supervisor-1', capacityOverridden: true, reason };
      const ticket = createBaseTicket();

      expect(() => TicketAssignmentVO.unassigned().assignManual(params)).toThrow(CAPACITY_OVERRIDE_REASON_REQUIRED);
      expect(() => ticket.assignManual(params)).toThrow(CAPACITY_OVERRIDE_REASON_REQUIRED);
      expect(ticket.assignment.isAssigned()).toBe(false);
    });

    it('allows an ordinary manual assignment without a reason', () => {
      const ticket = createBaseTicket();
      ticket.assignManual({ assigneeId: 'admin-1', assignedBy: 'supervisor-1', capacityOverridden: false });

      expect(ticket.assignment.isAssignedTo('admin-1')).toBe(true);
      expect(ticket.assignment.capacityOverridden).toBe(false);
    });
  });

  describe('SupportTicket', () => {
    it.each([
      [TicketPriority.P0, 400, 15, 120],
      [TicketPriority.P1, 300, 60, 480],
      [TicketPriority.P2, 200, 240, 1440],
      [TicketPriority.P3, 100, 1440, 4320],
    ])('uses the baseline score and deadlines for %s', (priority, score, firstResponseMinutes, resolutionMinutes) => {
      const createdAt = new Date('2026-12-01T00:00:00Z');
      const ticket = createBaseTicket(priority, createdAt);
      const elapsedMinutes = (deadline: Date) => (deadline.getTime() - createdAt.getTime()) / 60_000;

      expect(ticket.effectivePriorityScore).toBe(score);
      expect(elapsedMinutes(ticket.sla.firstResponseDueAt)).toBe(firstResponseMinutes);
      expect(elapsedMinutes(ticket.sla.resolutionDueAt)).toBe(resolutionMinutes);
    });

    it.each<[SupportRoutingPoolKey, AdminPermission[]]>([
      [SupportRoutingPoolKey.ACCOUNT, [AdminPermission.USERS_VIEW]],
      [SupportRoutingPoolKey.KYC, [AdminPermission.KYC_VIEW]],
      [SupportRoutingPoolKey.BILLING, [AdminPermission.BILLING_VIEW]],
      [SupportRoutingPoolKey.SCENE_PARTNER, [AdminPermission.SCENE_PARTNER_MANAGE]],
      [SupportRoutingPoolKey.LUMEN, [AdminPermission.LUMEN_MANAGE]],
      [SupportRoutingPoolKey.SAFETY, [AdminPermission.SUPPORT_SAFETY_REVIEW]],
      [SupportRoutingPoolKey.GENERAL, []],
    ])('preserves routing and manual assignment permissions for %s', (routingPool, additionalPermissions) => {
      const expected = [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE, ...additionalPermissions];
      const snapshot = createBaseTicket().toJSON();
      const classification = { ...snapshot.classification, routingPool };
      const ticket = SupportTicket.restore({ ...snapshot, classification });
      const p0Ticket = SupportTicket.restore({ ...snapshot, classification, priority: TicketPriority.P0 });
      const p0Expected =
        routingPool === SupportRoutingPoolKey.SAFETY ? expected : [...expected, AdminPermission.SUPPORT_SAFETY_REVIEW];

      expect(SupportRotationPool.create(routingPool).requiredPermissions).toEqual(expected);
      expect(ticket.getManualAssignmentPermissions()).toEqual(expected);
      expect(p0Ticket.getManualAssignmentPermissions()).toEqual(p0Expected);
    });

    it('uses safety permissions for unclassified P0 tickets', () => {
      expect(createBaseTicket().getAssignmentPermissions()).toBeNull();
      expect(createBaseTicket(TicketPriority.P0).getManualAssignmentPermissions()).toEqual([
        AdminPermission.SUPPORT_VIEW,
        AdminPermission.SUPPORT_MANAGE,
        AdminPermission.SUPPORT_SAFETY_REVIEW,
      ]);
    });

    it.each([
      [TicketStatus.OPEN, true],
      [TicketStatus.IN_PROGRESS, true],
      [TicketStatus.WAITING_FOR_INTERNAL, true],
      [TicketStatus.WAITING_FOR_USER, false],
      [TicketStatus.RESOLVED, false],
      [TicketStatus.CLOSED, false],
    ])('counts assigned capacity for %s as %s', (status, consumesCapacity) => {
      const snapshot = createBaseTicket().toJSON();
      const assignment = TicketAssignmentVO.unassigned().assignRoundRobin('admin-1').toJSON();

      expect(SupportTicket.restore({ ...snapshot, status }).consumesAgentCapacity()).toBe(false);
      expect(SupportTicket.restore({ ...snapshot, status, assignment }).consumesAgentCapacity()).toBe(consumesCapacity);
    });

    it.each([
      [ClassificationStatus.PENDING, null],
      [ClassificationStatus.NEEDS_MANUAL_TRIAGE, null],
      [ClassificationStatus.CLASSIFIED, SupportRoutingPoolKey.BILLING],
      [ClassificationStatus.CONFIRMED, SupportRoutingPoolKey.BILLING],
    ])('resolves the round-robin pool for a billing ticket in %s', (status, expectedPool) => {
      const snapshot = createBaseTicket().toJSON();
      const classification = { ...snapshot.classification, status, routingPool: SupportRoutingPoolKey.BILLING };
      const ticket = SupportTicket.restore({ ...snapshot, status: TicketStatus.IN_PROGRESS, classification });

      expect(ticket.getRoundRobinRoutingPool()).toBe(expectedPool);
      ticket.requestUserInformation();
      expect(ticket.getRoundRobinRoutingPool()).toBeNull();
    });

    it('assigns a safety P0 during triage and keeps a P0 out of ordinary pools', () => {
      const ticket = createBaseTicket();
      expect(() => ticket.assignRoundRobin('admin-1')).toThrow(DomainException);
      ticket.escalateToSafetyP0();
      ticket.markNeedsManualTriage();
      expect(ticket.getRoundRobinRoutingPool()).toBe(SupportRoutingPoolKey.SAFETY);

      const snapshot = ticket.toJSON();
      const classification = {
        ...snapshot.classification,
        status: ClassificationStatus.CONFIRMED,
        routingPool: SupportRoutingPoolKey.BILLING,
      };
      expect(SupportTicket.restore({ ...snapshot, classification }).getRoundRobinRoutingPool()).toBeNull();

      ticket.assignRoundRobin('admin-1');
      expect(ticket.consumesAgentCapacity()).toBe(true);
      expect(ticket.getRoundRobinRoutingPool()).toBeNull();
      expect(ticket.getAssignedRoundRobinRoutingPool()).toBe(SupportRoutingPoolKey.SAFETY);
    });

    it.each([
      [TicketPriority.P0, ClassificationStatus.PENDING, null],
      [TicketPriority.P0, ClassificationStatus.CLASSIFIED, SupportRoutingPoolKey.SAFETY],
      [TicketPriority.P1, ClassificationStatus.NEEDS_MANUAL_TRIAGE, null],
      [TicketPriority.P1, ClassificationStatus.CONFIRMED, SupportRoutingPoolKey.SAFETY],
    ])('resolves the safety round-robin pool for %s with %s classification', (priority, status, expectedPool) => {
      const snapshot = createBaseTicket(priority).toJSON();
      const classification = { ...snapshot.classification, status, routingPool: SupportRoutingPoolKey.SAFETY };
      const ticket = SupportTicket.restore({ ...snapshot, status: TicketStatus.WAITING_FOR_INTERNAL, classification });
      expect(ticket.getRoundRobinRoutingPool()).toBe(expectedPool);
    });

    it('supports lifecycle transitions, 7-day reopen, and close invariants', () => {
      const createdAt = new Date('2026-12-01T00:00:00Z');
      const ticket = createBaseTicket(TicketPriority.P2, createdAt);

      ticket.startInvestigation(new Date('2026-12-01T01:00:00Z'));
      expect(ticket.status).toBe(TicketStatus.IN_PROGRESS);

      ticket.requestUserInformation(new Date('2026-12-01T02:00:00Z'));
      expect(ticket.status).toBe(TicketStatus.WAITING_FOR_USER);

      ticket.resumeFromUserReply(new Date('2026-12-01T03:00:00Z'));
      expect(ticket.status).toBe(TicketStatus.IN_PROGRESS);

      ticket.resolve({ resolutionSummary: 'Regenerated invoice link.', now: new Date('2026-12-01T04:00:00Z') });
      expect(ticket.status).toBe(TicketStatus.RESOLVED);
      expect(ticket.isTerminal()).toBe(true);

      ticket.reopen({ firstResponseMinutes: 240, resolutionMinutes: 1440 }, new Date('2026-12-05T04:00:00Z'));
      expect(ticket.status).toBe(TicketStatus.OPEN);

      ticket.resolve({ resolutionSummary: 'Confirmed working.', now: new Date('2026-12-05T05:00:00Z') });
      expect(() =>
        ticket.reopen({ firstResponseMinutes: 240, resolutionMinutes: 1440 }, new Date('2026-12-20T05:00:00Z')),
      ).toThrow(DomainException);

      ticket.close(new Date('2026-12-12T05:00:00Z'));
      expect(ticket.status).toBe(TicketStatus.CLOSED);
    });

    it.each([
      [TicketPriority.P0, 400, false],
      [TicketPriority.P1, 300, false],
      [TicketPriority.P2, 300, true],
      [TicketPriority.P3, 200, true],
    ])('applies the aging rule for %s', (priority, expectedScore, eligible) => {
      const createdAt = new Date('2026-12-01T00:00:00Z');
      const ticket = createBaseTicket(priority, createdAt);
      const threshold = new Date((createdAt.getTime() + ticket.sla.resolutionDueAt.getTime() * 3) / 4);
      expect(ticket.applySlaPriorityAging(new Date(threshold.getTime() - 1))).toBe(false);
      expect(ticket.applySlaPriorityAging(threshold)).toBe(eligible);
      expect(ticket.effectivePriorityScore).toBe(expectedScore);
      expect(ticket.sla.slaFlags.agedAt).toEqual(eligible ? threshold : null);
      expect(ticket.applySlaPriorityAging(threshold)).toBe(false);
    });

    it('records the two breaches independently and only once per SLA episode', () => {
      const ticket = createBaseTicket(TicketPriority.P0);
      const { firstResponseDueAt, resolutionDueAt } = ticket.sla;
      ticket.requestUserInformation();
      expect(ticket.recordSlaBreaches(new Date(firstResponseDueAt.getTime() - 1))).toEqual({
        firstResponseBreached: false,
        resolutionBreached: false,
      });
      expect(ticket.recordSlaBreaches(firstResponseDueAt)).toEqual({
        firstResponseBreached: true,
        resolutionBreached: false,
      });
      expect(ticket.recordSlaBreaches(resolutionDueAt)).toEqual({
        firstResponseBreached: false,
        resolutionBreached: true,
      });
      expect(ticket.recordSlaBreaches(resolutionDueAt)).toEqual({
        firstResponseBreached: false,
        resolutionBreached: false,
      });
      expect(ticket.sla.slaBreached).toBe(true);
    });

    it('suppresses first-response breaches after a reply and stops monitoring terminal tickets', () => {
      const ticket = createBaseTicket();
      ticket.recordFirstPublicAdminReply(ticket.createdAt);
      const cutoff = ticket.sla.resolutionDueAt;
      expect(ticket.recordSlaBreaches(cutoff)).toEqual({ firstResponseBreached: false, resolutionBreached: true });
      const terminal = createBaseTicket();
      terminal.resolve({ resolutionSummary: 'Issue resolved.', now: terminal.createdAt });
      expect(terminal.recordSlaBreaches(cutoff)).toEqual({ firstResponseBreached: false, resolutionBreached: false });
    });

    it('resets aging and resolution SLA on reopen while retaining first-response history', () => {
      const ticket = createBaseTicket(TicketPriority.P3, new Date('2026-12-01T00:00:00Z'));
      const replyAt = new Date('2026-12-02T01:00:00Z');
      ticket.recordFirstPublicAdminReply(replyAt);
      expect(ticket.applySlaPriorityAging(new Date('2026-12-03T12:00:00Z'))).toBe(true);
      ticket.resolve({ resolutionSummary: 'Issue resolved', now: new Date('2026-12-04T01:00:00Z') });

      const snapshot = ticket.toJSON();
      const reopened = SupportTicket.restore({
        ...snapshot,
        sla: {
          ...snapshot.sla,
          slaBreached: true,
          slaFlags: {
            ...snapshot.sla.slaFlags,
            firstResponseBreachedAt: snapshot.sla.firstResponseDueAt,
            resolutionBreachedAt: snapshot.sla.resolutionDueAt,
          },
        },
      });
      reopened.reopen({ firstResponseMinutes: 30, resolutionMinutes: 90 }, new Date('2026-12-05T02:00:00Z'));

      expect(reopened.priority).toBe(TicketPriority.P3);
      expect(reopened.effectivePriorityScore).toBe(100);
      expect(reopened.sla).toEqual({
        firstResponseDueAt: snapshot.sla.firstResponseDueAt,
        resolutionDueAt: new Date('2026-12-05T03:30:00Z'),
        firstRespondedAt: replyAt,
        slaBreached: true,
        slaFlags: {
          firstResponseBreachedAt: snapshot.sla.firstResponseDueAt,
          resolutionBreachedAt: null,
          agedAt: null,
        },
      });
    });

    it('enforces ownership, follow-up parent, reply, triage, and safety access rules', () => {
      const ticket = createBaseTicket();
      expect(() => ticket.assertOwnedByUser('user-2')).toThrow(DomainException);
      expect(() => ticket.assertOwnedByUser('user-1')).not.toThrow();
      expect(ticket.isRequestedByEmail('USER@example.com')).toBe(true);
      expect(() => ticket.assertAcceptsUserReply()).not.toThrow();

      expect(() => ticket.assertValidFollowUpParent('user-1', 'user@example.com')).toThrow(DomainException);
      ticket.confirmManualTriage({
        topic: SupportTopic.BILLING_PAYMENT_FAILED,
        priority: TicketPriority.P1,
        slaWindow: { firstResponseMinutes: 60, resolutionMinutes: 480 },
        triagedByAdminId: 'admin-1',
      });
      expect(ticket.classification.status).toBe(ClassificationStatus.CONFIRMED);
      expect(ticket.classification.routingPool).toBe(SupportRoutingPoolKey.BILLING);
      expect(ticket.priority).toBe(TicketPriority.P1);

      expect(ticket.canAdminAccess([AdminPermission.SUPPORT_VIEW], false)).toBe(true);
      ticket.escalateToSafetyP0();
      expect(ticket.canAdminAccess([AdminPermission.SUPPORT_VIEW], false)).toBe(false);
      expect(ticket.canAdminAccess([AdminPermission.SUPPORT_SAFETY_REVIEW], false)).toBe(true);
      expect(ticket.canAdminAccess([], true)).toBe(true);
      expect(() => ticket.assertAdminCanAccess([AdminPermission.SUPPORT_VIEW], false)).toThrow(DomainException);

      ticket.resolve({ resolutionSummary: 'Resolved.', now: new Date('2026-12-10T00:00:00Z') });
      expect(() => ticket.assertAcceptsUserReply()).toThrow(DomainException);
      expect(() =>
        ticket.confirmManualTriage({
          topic: SupportTopic.GENERAL_OTHER_INQUIRY,
          priority: TicketPriority.P3,
          slaWindow: { firstResponseMinutes: 1440, resolutionMinutes: 4320 },
          triagedByAdminId: 'admin-1',
        }),
      ).toThrow(DomainException);
      ticket.close(new Date('2026-12-18T00:00:00Z'));
      expect(() => ticket.assertValidFollowUpParent('user-1', 'user@example.com')).not.toThrow();
    });
  });

  describe('SupportAgentWorkload & SupportRotationPool', () => {
    it('enforces capacity cap unless overridden and prevents negative release', () => {
      const workload = SupportAgentWorkload.create('admin-1');
      workload.reserveSlot(1);
      expect(workload.hasAvailableSlot(1)).toBe(false);
      expect(() => workload.reserveSlot(1)).toThrow(DomainException);

      workload.reserveSlot(1, true);
      expect(workload.activeCount).toBe(2);

      workload.releaseSlot();
      workload.releaseSlot();
      expect(workload.activeCount).toBe(0);
      expect(() => workload.releaseSlot()).toThrow(DomainException);
    });

    it('orders candidates deterministically after pool cursor with wrap-around', () => {
      const pool = SupportRotationPool.create(SupportRoutingPoolKey.BILLING);
      expect(pool.orderCandidatesAfterCursor(['admin-c', 'admin-a', 'admin-b'])).toEqual([
        'admin-a',
        'admin-b',
        'admin-c',
      ]);

      pool.advanceCursor('admin-b');
      expect(pool.orderCandidatesAfterCursor(['admin-c', 'admin-a', 'admin-b'])).toEqual([
        'admin-c',
        'admin-a',
        'admin-b',
      ]);
    });

    it('starts after a removed cursor owner and wraps when the cursor is largest', () => {
      const pool = SupportRotationPool.create(SupportRoutingPoolKey.SAFETY);
      pool.advanceCursor('admin-b');
      expect(pool.orderCandidatesAfterCursor(['admin-c', 'admin-a', 'admin-B', 'admin-c'])).toEqual([
        'admin-c',
        'admin-B',
        'admin-a',
      ]);
      expect(pool.lastAssignedAdminId).toBe('admin-b');

      pool.advanceCursor('admin-z');
      expect(pool.orderCandidatesAfterCursor(['admin-c', 'admin-A'])).toEqual(['admin-A', 'admin-c']);
      expect(pool.orderCandidatesAfterCursor([])).toEqual([]);
      expect(pool.requiredPermissions).toContain(AdminPermission.SUPPORT_SAFETY_REVIEW);
    });
  });

  describe('SupportMessage', () => {
    it('masks admin public replies as MERGE Support and rejects disallowed attachment MIME types', () => {
      const publicAdminReply = SupportMessage.create({
        ticketId: 'ticket-1',
        visibility: SupportMessageVisibility.PUBLIC,
        senderType: SupportSenderType.ADMIN,
        senderId: 'admin-1',
        senderDisplayAlias: 'Real Admin Name',
        body: 'We have refreshed your subscription status.',
      });
      expect(publicAdminReply.senderDisplayAlias).toBe('MERGE Support');

      let caught: unknown;
      try {
        SupportMessage.create({
          ticketId: 'ticket-1',
          visibility: SupportMessageVisibility.PUBLIC,
          senderType: SupportSenderType.USER,
          senderId: 'user-1',
          body: 'See attached file',
          attachments: [
            {
              s3Key: 'support-attachments/ticket-1/evil.svg',
              fileName: 'evil.svg',
              mimeType: 'image/svg+xml',
              sizeBytes: 1024,
              scanStatus: AttachmentScanStatus.PENDING,
            },
          ],
        });
      } catch (err: unknown) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(DomainException);
      expect((caught as DomainException).code).toBe(ErrorCode.VALIDATION_FAILED);
    });
  });
});
