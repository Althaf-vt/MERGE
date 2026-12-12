import 'reflect-metadata';
import { AdminAuditAction, AdminAuditResourceType } from '../../../../admin/domain/enums/admin-audit.enums';
import {
  AUDIT_LOG_METADATA_KEY,
  AuditLogMetadataOptions,
} from '../../../../admin/presentation/decorators/audit-log.decorator';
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
import { ManualSupportTicketAssignmentResult } from '../../../application/interfaces/assign-support-ticket-manually.use-case.interface';
import { SupportMessageVisibility, SupportTopic, TicketPriority } from '../../../domain/enums/support.enums';
import { AdminSupportController } from '../admin-support.controller';

describe('AdminSupportController', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  function makeAuthenticatedRequest(): AuthenticatedRequest {
    return {
      user: { userId: 'admin-1', email: 'admin@example.com', role: 'ADMIN' },
    } as AuthenticatedRequest;
  }

  function getControllerHandler(methodName: 'assignTicket' | 'replayAssignmentAudit'): object {
    const handler: unknown = Object.getOwnPropertyDescriptor(AdminSupportController.prototype, methodName)?.value;
    if (typeof handler !== 'function') throw new Error();
    return handler;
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

  it('records assignment overrides and audit replays with their resource metadata', () => {
    const assignmentAudit = Reflect.getMetadata(
      AUDIT_LOG_METADATA_KEY,
      getControllerHandler('assignTicket'),
    ) as AuditLogMetadataOptions<ManualSupportTicketAssignmentResult>;
    const replayAudit = Reflect.getMetadata(
      AUDIT_LOG_METADATA_KEY,
      getControllerHandler('replayAssignmentAudit'),
    ) as AuditLogMetadataOptions<void>;
    const request = { ...makeAuthenticatedRequest(), params: { id: ticketId } } as AuthenticatedRequest;

    expect(assignmentAudit.resourceType).toBe(AdminAuditResourceType.SUPPORT_TICKET);
    expect(typeof assignmentAudit.action).toBe('function');
    expect(assignmentAudit.extractResourceId(request, { success: true })).toBe(ticketId);
    expect(replayAudit).toMatchObject({
      action: AdminAuditAction.SUPPORT_TICKET_AUDIT_REPLAYED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET_ACTIVITY,
    });
  });
});
