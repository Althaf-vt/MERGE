import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import {
  AttachmentScanStatus,
  SubmissionChannel,
  SupportMessageVisibility,
  SupportRoutingPoolKey,
  SupportSenderType,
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
      });
      expect(manualReassigned.isAssignedTo('admin-2')).toBe(true);
      expect(manualReassigned.capacityOverridden).toBe(true);

      const released = manualReassigned.release();
      expect(released.isAssigned()).toBe(false);
      expect(() => released.release()).toThrow(DomainException);
    });
  });

  describe('SupportTicket', () => {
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

    it('ages unassigned P3 priority at 75% SLA window and caps below P0', () => {
      const createdAt = new Date('2026-12-01T00:00:00Z');
      const ticket = createBaseTicket(TicketPriority.P3, createdAt);
      const before75 = new Date('2026-12-02T00:00:00Z');
      expect(ticket.applySlaPriorityAging(before75)).toBe(false);

      const after75 = new Date('2026-12-03T12:00:00Z');
      expect(ticket.applySlaPriorityAging(after75)).toBe(true);
      expect(ticket.effectivePriorityScore).toBe(200);
      expect(ticket.applySlaPriorityAging(after75)).toBe(false);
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
