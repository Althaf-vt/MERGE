import { CallHandler, ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { GUARDS_METADATA, INTERCEPTORS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { from, throwError } from 'rxjs';
import { SUPPORT_ASSIGNMENT_COMMITTED } from '../../../../../shared/domain/events/support-assignment-events.contract';
import { AdminPermissionsGuard } from '../../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { IAdminAuditFacade } from '../../../application/interfaces/admin-audit-facade.interface';
import { AdminAuditDtoMapper } from '../../../application/mappers/admin-audit-dto.mapper';
import { ADMIN_SUPPORT_AUDIT_CONSTANTS } from '../../../domain/constants/admin-audit.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AdminSessionGuard } from '../../../infrastructure/security/guards/admin-session.guard';
import { AUDIT_LOG_METADATA_KEY, AuditLogMetadataOptions } from '../../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../interceptors/admin-audit.interceptor';
import {
  AuditSupportAssignmentAuditReplay,
  AuditSupportTicketRelease,
  AuditSupportTicketReply,
  AuditSupportTicketResolution,
  AuditSupportTicketStatusUpdate,
  AuditSupportTicketTriage,
  UseAdminSupportHttpSecurity,
} from '../admin-support-http.contract';

@UseAdminSupportHttpSecurity()
class AdminSupportHttpFixture {
  @AuditSupportTicketTriage()
  triage(): void {}

  @AuditSupportTicketReply()
  reply(): void {}

  @AuditSupportTicketStatusUpdate()
  status(): void {}

  @AuditSupportTicketResolution()
  resolve(): void {}

  @AuditSupportTicketRelease()
  release(): void {}

  @AuditSupportAssignmentAuditReplay()
  replay(): void {}
}

function getHandler(name: keyof AdminSupportHttpFixture): (...args: never[]) => unknown {
  const handler: unknown = Object.getOwnPropertyDescriptor(AdminSupportHttpFixture.prototype, name)?.value;
  if (typeof handler !== 'function') throw new Error(`Missing handler: ${String(name)}`);
  return handler as (...args: never[]) => unknown;
}

describe('Admin Support HTTP contract', () => {
  const reflector = new Reflector();

  async function runIntercepted(
    interceptor: AdminAuditInterceptor,
    methodName: keyof AdminSupportHttpFixture,
    req: Record<string, unknown>,
    responseData: unknown,
  ): Promise<void> {
    const handler = getHandler(methodName);
    const context = {
      getHandler: () => handler,
      switchToHttp: () => ({ getRequest: () => req }),
    } as unknown as ExecutionContext;
    const next: CallHandler = { handle: () => from(Promise.resolve({ data: responseData })) };

    await new Promise<void>((resolve, reject) => {
      interceptor.intercept(context, next).subscribe({
        error: (err: unknown) => setImmediate(() => reject(err instanceof Error ? err : new Error(String(err)))),
        complete: () => setImmediate(resolve),
      });
    });
  }

  it('applies the Admin authentication, session, permission, and audit pipeline', () => {
    expect(reflector.get(GUARDS_METADATA, AdminSupportHttpFixture)).toEqual([
      JwtAuthGuard,
      AdminSessionGuard,
      AdminPermissionsGuard,
    ]);
    expect(reflector.get(INTERCEPTORS_METADATA, AdminSupportHttpFixture)).toEqual([AdminAuditInterceptor]);
  });

  it('maps Support route decorators to Admin-owned audit actions and resources', () => {
    const auditFor = (name: keyof AdminSupportHttpFixture): AuditLogMetadataOptions =>
      reflector.get<AuditLogMetadataOptions>(AUDIT_LOG_METADATA_KEY, getHandler(name));

    expect(auditFor('triage')).toMatchObject({
      action: AdminAuditAction.SUPPORT_TICKET_TRIAGED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET,
    });
    expect(auditFor('reply').action).toBe(AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED);
    expect(auditFor('status').action).toBe(AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED);
    expect(auditFor('resolve').action).toBe(AdminAuditAction.SUPPORT_TICKET_RESOLVED);
    expect(auditFor('release').action).toBe(AdminAuditAction.SUPPORT_TICKET_RELEASED);
    expect(auditFor('replay')).toMatchObject({
      action: AdminAuditAction.SUPPORT_TICKET_AUDIT_REPLAYED,
      resourceType: AdminAuditResourceType.SUPPORT_TICKET_ACTIVITY,
    });
  });

  it('extracts safe lifecycle details and excludes message bodies, attachments, and summaries', async () => {
    const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
    const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
    const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);

    const baseReq = {
      user: { userId: 'admin-1', email: 'admin@merge.test' },
      params: { id: 'ticket-1' },
      body: {
        body: 'Sensitive message body',
        resolutionSummary: 'Sensitive resolution summary',
        reason: 'Sensitive reason',
      },
      ip: '203.0.113.10',
      headers: {},
    };

    await runIntercepted(interceptor, 'triage', baseReq, {
      topic: 'BILLING_PAYMENT_FAILED',
      priority: 'P1',
      reason: 'Internal classifier reason',
    });
    await runIntercepted(interceptor, 'reply', baseReq, {
      id: 'msg-1',
      visibility: 'PUBLIC',
      body: 'Secret reply body',
      attachments: [{ fileName: 'secret.pdf' }],
    });
    await runIntercepted(interceptor, 'reply', baseReq, {
      id: 'msg-2',
      visibility: ADMIN_SUPPORT_AUDIT_CONSTANTS.INTERNAL_VISIBILITY,
      body: 'Secret internal note',
    });
    await runIntercepted(interceptor, 'status', baseReq, { status: 'WAITING_ON_USER' });
    await runIntercepted(interceptor, 'status', baseReq, { status: 'WAITING_INTERNAL' });
    await runIntercepted(interceptor, 'resolve', baseReq, { status: 'RESOLVED' });
    await runIntercepted(interceptor, 'release', baseReq, { status: 'OPEN' });

    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        action: AdminAuditAction.SUPPORT_TICKET_TRIAGED,
        details: { topic: 'BILLING_PAYMENT_FAILED', priority: 'P1' },
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        action: AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED,
        details: { visibility: 'PUBLIC', isInternal: false },
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        action: AdminAuditAction.SUPPORT_TICKET_MESSAGE_POSTED,
        details: { visibility: ADMIN_SUPPORT_AUDIT_CONSTANTS.INTERNAL_VISIBILITY, isInternal: true },
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      4,
      expect.objectContaining({
        action: AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED,
        details: { status: 'WAITING_ON_USER', outcome: 'WAITING_ON_USER' },
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      5,
      expect.objectContaining({
        action: AdminAuditAction.SUPPORT_TICKET_STATUS_UPDATED,
        details: { status: 'WAITING_INTERNAL', outcome: 'WAITING_INTERNAL' },
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      6,
      expect.objectContaining({
        action: AdminAuditAction.SUPPORT_TICKET_RESOLVED,
        details: { status: 'RESOLVED', outcome: ADMIN_SUPPORT_AUDIT_CONSTANTS.OUTCOME_RESOLVED },
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      7,
      expect.objectContaining({
        action: AdminAuditAction.SUPPORT_TICKET_RELEASED,
        details: { status: 'OPEN', outcome: ADMIN_SUPPORT_AUDIT_CONSTANTS.OUTCOME_RELEASED },
      }),
    );

    const serializedCalls = JSON.stringify(recordAuditLogMock.mock.calls);
    expect(serializedCalls).not.toContain('Sensitive message body');
    expect(serializedCalls).not.toContain('Secret reply body');
    expect(serializedCalls).not.toContain('Secret internal note');
    expect(serializedCalls).not.toContain('Sensitive resolution summary');
    expect(serializedCalls).not.toContain('secret.pdf');
    expect(serializedCalls).not.toContain('Internal classifier reason');
  });

  it('emits zero audit rows on missing or unauthorized tickets', async () => {
    const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
    const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
    const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);

    for (const [method, err] of [
      ['resolve', new NotFoundException('Ticket not found')] as const,
      ['release', new ForbiddenException('Unauthorized ticket')] as const,
    ]) {
      const handler = getHandler(method);
      const context = {
        getHandler: () => handler,
        switchToHttp: () => ({
          getRequest: () => ({
            user: { userId: 'admin-1' },
            params: { id: 'ticket-missing' },
            ip: '127.0.0.1',
            headers: {},
          }),
        }),
      } as unknown as ExecutionContext;

      await new Promise<void>((resolve) => {
        interceptor.intercept(context, { handle: () => throwError(() => err) }).subscribe({
          error: () => setImmediate(resolve),
        });
      });
    }

    expect(recordAuditLogMock).not.toHaveBeenCalled();
  });

  it.each([
    {
      label: 'first assignment',
      previousAssigneeId: null,
      capacityOverridden: false,
      expectedAction: AdminAuditAction.SUPPORT_TICKET_ASSIGNED,
    },
    {
      label: 'reassignment',
      previousAssigneeId: 'agent-0',
      capacityOverridden: false,
      expectedAction: AdminAuditAction.SUPPORT_TICKET_REASSIGNED,
    },
    {
      label: 'capacity override on first assignment',
      previousAssigneeId: null,
      capacityOverridden: true,
      expectedAction: AdminAuditAction.SUPPORT_CAPACITY_OVERRIDDEN,
    },
    {
      label: 'capacity override on reassignment',
      previousAssigneeId: 'agent-0',
      capacityOverridden: true,
      expectedAction: AdminAuditAction.SUPPORT_CAPACITY_OVERRIDDEN,
    },
  ])(
    'maps canonical SupportAssignmentCommittedEvent for $label without free-text reason',
    ({ previousAssigneeId, capacityOverridden, expectedAction }) => {
      const occuredOn = new Date('2026-12-16T01:00:00.000Z');
      const dto = AdminAuditDtoMapper.fromSupportAssignment({
        eventName: SUPPORT_ASSIGNMENT_COMMITTED,
        occuredOn,
        activityId: 'act-1',
        ticketId: 'ticket-1',
        actorId: 'admin-1',
        assigneeId: 'agent-1',
        previousAssigneeId,
        capacityOverridden,
        reason: 'Urgent queue override',
      });

      expect(dto).toEqual({
        supportActivityId: 'act-1',
        adminId: 'admin-1',
        action: expectedAction,
        resourceType: AdminAuditResourceType.SUPPORT_TICKET,
        resourceId: 'ticket-1',
        details: {
          assigneeId: 'agent-1',
          previousAssigneeId,
          capacityOverridden,
        },
        createdAt: occuredOn,
      });
    },
  );
});
