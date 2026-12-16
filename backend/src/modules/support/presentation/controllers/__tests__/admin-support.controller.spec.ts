import 'reflect-metadata';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import {
  AdminReplySupportTicketDto,
  AssignSupportTicketDto,
  ConfirmSupportTicketTriageDto,
  ResolveSupportTicketDto,
} from '../../../application/dtos/support-ticket-action.dto';
import {
  AdminSupportOperationalMetricsQueryDto,
  AdminSupportTicketQueryDto,
} from '../../../application/dtos/support-ticket-query.dto';
import { SupportMessageVisibility, SupportTopic, TicketPriority } from '../../../domain/enums/support.enums';
import { AdminSupportController } from '../admin-support.controller';

describe('AdminSupportController', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  function makeAuthenticatedRequest(): AuthenticatedRequest {
    return {
      user: { userId: 'admin-1', email: 'admin@example.com', role: 'ADMIN' },
    } as AuthenticatedRequest;
  }

  function createFixture() {
    const getQueue = { execute: jest.fn().mockResolvedValue({ items: [], total: 0 }) };
    const getTicketDetail = { execute: jest.fn().mockResolvedValue({ ticket: {}, messages: [], activities: [] }) };
    const getWorkload = { execute: jest.fn().mockResolvedValue([]) };
    const getMetrics = { execute: jest.fn().mockResolvedValue({ totalTicketCount: 0 }) };
    const triageTicket = { execute: jest.fn().mockResolvedValue({}) };
    const replyToTicket = { execute: jest.fn().mockResolvedValue({ id: 'message-1' }) };
    const requestInfo = { execute: jest.fn().mockResolvedValue({}) };
    const markWaitingInternal = { execute: jest.fn().mockResolvedValue({}) };
    const resolveTicket = { execute: jest.fn().mockResolvedValue({}) };
    const assignTicket = { execute: jest.fn().mockResolvedValue({ ticketId, assignment: { assignedTo: 'agent-1' } }) };
    const releaseTicket = { execute: jest.fn().mockResolvedValue({}) };
    const presignAttachment = { execute: jest.fn().mockResolvedValue({ url: 'https://signed.example/file' }) };
    const replayAssignmentAudit = { execute: jest.fn().mockResolvedValue(undefined) };

    return {
      controller: new AdminSupportController(
        getQueue,
        getTicketDetail,
        getWorkload,
        getMetrics,
        triageTicket,
        replyToTicket,
        requestInfo,
        markWaitingInternal,
        resolveTicket,
        assignTicket,
        releaseTicket,
        presignAttachment,
        replayAssignmentAudit,
      ),
      getQueue,
      getTicketDetail,
      getWorkload,
      getMetrics,
      triageTicket,
      replyToTicket,
      requestInfo,
      markWaitingInternal,
      resolveTicket,
      assignTicket,
      releaseTicket,
      presignAttachment,
      replayAssignmentAudit,
    };
  }

  it('passes validated queue, workload, metrics, and detail requests to their use cases', async () => {
    const fixture = createFixture();
    const request = makeAuthenticatedRequest();
    const queueQuery = new AdminSupportTicketQueryDto();
    const metricsQuery = new AdminSupportOperationalMetricsQueryDto();
    metricsQuery.from = new Date('2026-12-01T00:00:00.000Z');
    metricsQuery.to = new Date('2026-12-13T00:00:00.000Z');

    await fixture.controller.getQueue(request, queueQuery);
    await fixture.controller.getWorkload(request);
    await fixture.controller.getMetrics(request, metricsQuery);
    await fixture.controller.getTicketDetail(request, ticketId);

    expect(fixture.getQueue.execute).toHaveBeenCalledWith('admin-1', queueQuery);
    expect(fixture.getWorkload.execute).toHaveBeenCalledWith('admin-1');
    expect(fixture.getMetrics.execute).toHaveBeenCalledWith('admin-1', metricsQuery);
    expect(fixture.getTicketDetail.execute).toHaveBeenCalledWith('admin-1', ticketId);
  });

  it('maps admin ticket actions to their use cases without controller-side business logic', async () => {
    const fixture = createFixture();
    const request = makeAuthenticatedRequest();
    const triage = new ConfirmSupportTicketTriageDto();
    triage.topic = SupportTopic.BILLING_PAYMENT_FAILED;
    triage.priority = TicketPriority.P1;
    const reply = new AdminReplySupportTicketDto();
    reply.body = 'We are reviewing this.';
    reply.visibility = SupportMessageVisibility.INTERNAL_NOTE;
    const resolution = new ResolveSupportTicketDto();
    resolution.resolutionSummary = 'The billing issue is resolved.';
    const assignment = new AssignSupportTicketDto();
    assignment.assigneeId = 'agent-1';
    assignment.capacityOverridden = true;
    assignment.reason = 'Urgent coverage';

    await fixture.controller.confirmTriage(request, ticketId, triage);
    await fixture.controller.replyToTicket(request, ticketId, reply);
    await fixture.controller.requestInfo(request, ticketId);
    await fixture.controller.markWaitingInternal(request, ticketId);
    await fixture.controller.resolveTicket(request, ticketId, resolution);
    await fixture.controller.assignTicket(request, ticketId, assignment);
    await fixture.controller.releaseTicket(request, ticketId);

    expect(fixture.triageTicket.execute).toHaveBeenCalledWith({
      ticketId,
      adminId: 'admin-1',
      topic: triage.topic,
      priority: triage.priority,
    });
    expect(fixture.replyToTicket.execute).toHaveBeenCalledWith({
      ticketId,
      adminId: 'admin-1',
      body: reply.body,
      visibility: reply.visibility,
      attachments: undefined,
    });
    expect(fixture.requestInfo.execute).toHaveBeenCalledWith({ ticketId, adminId: 'admin-1' });
    expect(fixture.markWaitingInternal.execute).toHaveBeenCalledWith({ ticketId, adminId: 'admin-1' });
    expect(fixture.resolveTicket.execute).toHaveBeenCalledWith({
      ticketId,
      adminId: 'admin-1',
      resolutionSummary: resolution.resolutionSummary,
    });
    expect(fixture.assignTicket.execute).toHaveBeenCalledWith({
      ticketId,
      actorId: 'admin-1',
      assigneeId: 'agent-1',
      force: true,
      reason: 'Urgent coverage',
    });
    expect(fixture.releaseTicket.execute).toHaveBeenCalledWith({ ticketId, adminId: 'admin-1' });
  });

  it('presigns ticket attachments and replays assignment audit events', async () => {
    const fixture = createFixture();

    await fixture.controller.presignAttachment(makeAuthenticatedRequest(), ticketId, 'message-1', 2);
    await fixture.controller.replayAssignmentAudit('activity-1');

    expect(fixture.presignAttachment.execute).toHaveBeenCalledWith({
      ticketId,
      messageId: 'message-1',
      attachmentIndex: 2,
      adminId: 'admin-1',
    });
    expect(fixture.replayAssignmentAudit.execute).toHaveBeenCalledWith('activity-1');
  });

  it('propagates errors on missing/unauthorized tickets and illegal transitions without swallowing', async () => {
    const fixture = createFixture();
    const request = makeAuthenticatedRequest();
    fixture.resolveTicket.execute.mockRejectedValueOnce(new Error('Ticket not found'));
    fixture.requestInfo.execute.mockRejectedValueOnce(new Error('Illegal transition'));

    const resolution = new ResolveSupportTicketDto();
    resolution.resolutionSummary = 'Resolved';

    await expect(fixture.controller.resolveTicket(request, 'missing-id', resolution)).rejects.toThrow(
      'Ticket not found',
    );
    await expect(fixture.controller.requestInfo(request, ticketId)).rejects.toThrow('Illegal transition');
  });

  it('delegates public and internal message replies with visibility preserved', async () => {
    const fixture = createFixture();
    const request = makeAuthenticatedRequest();

    const publicReply = new AdminReplySupportTicketDto();
    publicReply.body = 'Public update';
    publicReply.visibility = SupportMessageVisibility.PUBLIC;

    await fixture.controller.replyToTicket(request, ticketId, publicReply);
    expect(fixture.replyToTicket.execute).toHaveBeenCalledWith({
      ticketId,
      adminId: 'admin-1',
      body: 'Public update',
      visibility: SupportMessageVisibility.PUBLIC,
      attachments: undefined,
    });
  });
});
