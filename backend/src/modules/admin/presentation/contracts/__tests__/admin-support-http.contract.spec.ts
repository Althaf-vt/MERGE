import 'reflect-metadata';
import { GUARDS_METADATA, INTERCEPTORS_METADATA } from '@nestjs/common/constants';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../../shared/presentation/interfaces/api-response.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AdminSessionGuard } from '../../../infrastructure/security/guards/admin-session.guard';
import { AUDIT_LOG_METADATA_KEY, AuditLogMetadataOptions } from '../../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../interceptors/admin-audit.interceptor';
import {
  AuditSupportAssignmentAuditReplay,
  AuditSupportTicketAssignment,
  AuditSupportTicketRelease,
  AuditSupportTicketReply,
  AuditSupportTicketResolution,
  AuditSupportTicketStatusUpdate,
  AuditSupportTicketTriage,
  UseAdminSupportHttpSecurity,
} from '../admin-support-http.contract';
import { AdminPermissionsGuard } from '../../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { JwtAuthGuard } from '../../../../../shared/infrastructure/security/guards/jwt-auth.guard';

interface AssignmentAuditResponse {
  assignment: {
    assignedTo: string | null;
    capacityOverridden: boolean;
  };
}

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

  @AuditSupportTicketAssignment()
  assign(): void {}

  @AuditSupportTicketRelease()
  release(): void {}

  @AuditSupportAssignmentAuditReplay()
  replay(): void {}
}

function getHandler(name: keyof AdminSupportHttpFixture): object {
  const handler: unknown = Object.getOwnPropertyDescriptor(AdminSupportHttpFixture.prototype, name)?.value;
  if (typeof handler !== 'function') throw new Error(`Missing handler: ${String(name)}`);
  return handler;
}

function makeRequest(params: Record<string, string>): AuthenticatedRequest {
  return {
    user: { userId: 'admin-1', email: 'admin@example.com', role: 'ADMIN' },
    params,
  } as AuthenticatedRequest;
}

describe('Admin Support HTTP contract', () => {
  it('applies the Admin authentication, session, permission, and audit pipeline', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AdminSupportHttpFixture)).toEqual([
      JwtAuthGuard,
      AdminSessionGuard,
      AdminPermissionsGuard,
    ]);
    expect(Reflect.getMetadata(INTERCEPTORS_METADATA, AdminSupportHttpFixture)).toEqual([AdminAuditInterceptor]);
  });

  it('maps Support route decorators to Admin-owned audit actions and resources', () => {
    const auditFor = (name: keyof AdminSupportHttpFixture): AuditLogMetadataOptions =>
      Reflect.getMetadata(AUDIT_LOG_METADATA_KEY, getHandler(name)) as AuditLogMetadataOptions;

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

  it('preserves assignment override action, resource ID, and audit details', () => {
    const metadata = Reflect.getMetadata(
      AUDIT_LOG_METADATA_KEY,
      getHandler('assign'),
    ) as AuditLogMetadataOptions<AssignmentAuditResponse>;
    const request = makeRequest({ id: 'ticket-1' });
    const normalResponse: ApiResponse<AssignmentAuditResponse> = {
      success: true,
      data: { assignment: { assignedTo: 'agent-1', capacityOverridden: false } },
    };
    const overrideResponse: ApiResponse<AssignmentAuditResponse> = {
      success: true,
      data: { assignment: { assignedTo: 'agent-1', capacityOverridden: true } },
    };

    if (typeof metadata.action !== 'function') throw new Error('Assignment audit action must be computed');
    expect(metadata.action(request, normalResponse)).toBe(AdminAuditAction.SUPPORT_TICKET_ASSIGNED);
    expect(metadata.action(request, overrideResponse)).toBe(AdminAuditAction.SUPPORT_CAPACITY_OVERRIDDEN);
    expect(metadata.resourceType).toBe(AdminAuditResourceType.SUPPORT_TICKET);
    expect(metadata.extractResourceId(request, overrideResponse)).toBe('ticket-1');
    expect(metadata.extractDetails?.(request, overrideResponse)).toEqual({
      assigneeId: 'agent-1',
      capacityOverridden: true,
    });
  });
});
