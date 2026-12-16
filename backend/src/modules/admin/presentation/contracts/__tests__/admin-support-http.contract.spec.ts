import { Reflector } from '@nestjs/core';
import { GUARDS_METADATA, INTERCEPTORS_METADATA } from '@nestjs/common/constants';
import { SUPPORT_ASSIGNMENT_COMMITTED } from '../../../../../shared/domain/events/support-assignment-events.contract';
import { AdminPermissionsGuard } from '../../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AdminAuditDtoMapper } from '../../../application/mappers/admin-audit-dto.mapper';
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
