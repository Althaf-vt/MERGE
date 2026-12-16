import { CallHandler, ConflictException, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { INTERCEPTORS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { from, throwError } from 'rxjs';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { IAdminAuditFacade } from '../../../application/interfaces/admin-audit-facade.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AUDIT_LOG_METADATA_KEY } from '../../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../interceptors/admin-audit.interceptor';
import {
  AuditReportClaim,
  AuditReportRelease,
  AuditReportResolution,
  AuditReportTakeover,
  UseAdminReportAudit,
} from '../admin-report-http.contract';

@UseAdminReportAudit()
class AdminReportHttpFixture {
  getQueue(): void {}

  getDetail(): void {}

  @AuditReportClaim()
  claimReport(): void {}

  @AuditReportRelease()
  releaseClaim(): void {}

  @AuditReportTakeover()
  takeoverClaim(): void {}

  @AuditReportResolution()
  resolveReport(): void {}
}

describe('Admin Report HTTP contract', () => {
  const reflector = new Reflector();

  function getHandler(methodName: keyof AdminReportHttpFixture): (...args: never[]) => unknown {
    const descriptor = Object.getOwnPropertyDescriptor(AdminReportHttpFixture.prototype, methodName);
    return descriptor?.value as (...args: never[]) => unknown;
  }

  async function runIntercepted(
    interceptor: AdminAuditInterceptor,
    methodName: keyof AdminReportHttpFixture,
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

  it('attaches AdminAuditInterceptor and leaves read handlers undecorated', () => {
    expect(reflector.get(INTERCEPTORS_METADATA, AdminReportHttpFixture)).toEqual([AdminAuditInterceptor]);
    expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getQueue'))).toBeUndefined();
    expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getDetail'))).toBeUndefined();
  });

  it('records REPORT_CLAIMED, REPORT_RELEASED, and REPORT_TAKEN_OVER with distinct actions', async () => {
    const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
    const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
    const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);

    const adminReq = {
      user: { userId: 'admin-1', email: 'admin@merge.test' },
      params: { id: 'rpt-10' },
      ip: '203.0.113.10',
      headers: {},
    };
    const superReq = {
      user: { userId: 'super-1', email: 'super@merge.test' },
      params: { id: 'rpt-10' },
      ip: '203.0.113.11',
      headers: {},
    };

    await runIntercepted(interceptor, 'claimReport', adminReq, { id: 'rpt-10' });
    await runIntercepted(interceptor, 'releaseClaim', adminReq, { id: 'rpt-10' });
    await runIntercepted(interceptor, 'takeoverClaim', superReq, { id: 'rpt-10' });

    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        adminId: 'admin-1',
        action: AdminAuditAction.REPORT_CLAIMED,
        resourceType: AdminAuditResourceType.REPORT,
        resourceId: 'rpt-10',
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        adminId: 'admin-1',
        action: AdminAuditAction.REPORT_RELEASED,
        resourceType: AdminAuditResourceType.REPORT,
        resourceId: 'rpt-10',
      }),
    );
    expect(recordAuditLogMock).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        adminId: 'super-1',
        action: AdminAuditAction.REPORT_TAKEN_OVER,
        resourceType: AdminAuditResourceType.REPORT,
        resourceId: 'rpt-10',
      }),
    );
  });

  it('emits zero audit rows on claim contention, denied release/takeover, and missing IDs', async () => {
    const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
    const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
    const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);

    for (const [method, err] of [
      ['claimReport', new ConflictException('Already claimed')] as const,
      ['releaseClaim', new ForbiddenException('Not claim owner')] as const,
      ['takeoverClaim', new ForbiddenException('Super admin required')] as const,
    ]) {
      const handler = getHandler(method);
      const context = {
        getHandler: () => handler,
        switchToHttp: () => ({
          getRequest: () => ({
            user: { userId: 'admin-1', email: 'admin@merge.test' },
            params: { id: 'rpt-10' },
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

    await runIntercepted(
      interceptor,
      'claimReport',
      { user: { userId: 'admin-1' }, params: { id: '   ' }, ip: '127.0.0.1', headers: {} },
      { id: '  ' },
    );

    expect(recordAuditLogMock).not.toHaveBeenCalled();
  });

  it.each([
    {
      label: 'DISMISSED_NO_VIOLATION with zero bulk closures',
      status: 'DISMISSED_NO_VIOLATION',
      appliedSanction: null,
      bulkClosedReportIds: [] as string[],
      expectedAction: AdminAuditAction.REPORT_DISMISSED,
    },
    {
      label: 'DISMISSED_FALSE_OR_ABUSIVE with partial bulk closures',
      status: 'DISMISSED_FALSE_OR_ABUSIVE',
      appliedSanction: null,
      bulkClosedReportIds: ['sib-1'],
      expectedAction: AdminAuditAction.REPORT_DISMISSED,
    },
    {
      label: 'SANCTION WARN',
      status: 'ACTIONED',
      appliedSanction: 'WARN',
      bulkClosedReportIds: [] as string[],
      expectedAction: AdminAuditAction.REPORT_SANCTIONED,
    },
    {
      label: 'SANCTION SUSPEND with multiple bulk closures',
      status: 'ACTIONED',
      appliedSanction: 'SUSPEND',
      bulkClosedReportIds: ['sib-2', 'sib-3'],
      expectedAction: AdminAuditAction.REPORT_SANCTIONED,
    },
    {
      label: 'SANCTION BAN',
      status: 'ACTIONED',
      appliedSanction: 'BAN',
      bulkClosedReportIds: ['sib-4'],
      expectedAction: AdminAuditAction.REPORT_SANCTIONED,
    },
  ])(
    'audits $label using returned resolution data and excludes moderationNote',
    async ({ status, appliedSanction, bulkClosedReportIds, expectedAction }) => {
      const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
      const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
      const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);

      const req = {
        user: { userId: 'admin-9', email: 'admin9@merge.test' },
        params: { id: 'rpt-20' },
        body: {
          moderationNote: 'Private internal moderation note',
          relatedReportIdsToClose: ['requested-but-ignored'],
        },
        ip: '203.0.113.20',
        headers: {},
      } as unknown as AuthenticatedRequest;

      await runIntercepted(interceptor, 'resolveReport', req as unknown as Record<string, unknown>, {
        report: { id: 'rpt-20', status },
        bulkClosedReportIds,
        appliedSanction,
      });

      expect(recordAuditLogMock).toHaveBeenCalledWith(
        expect.objectContaining({
          adminId: 'admin-9',
          action: expectedAction,
          resourceType: AdminAuditResourceType.REPORT,
          resourceId: 'rpt-20',
          details: {
            decision: status,
            ...(appliedSanction ? { sanction: appliedSanction } : {}),
            bulkClosedReportIds,
            bulkClosedCount: bulkClosedReportIds.length,
          },
        }),
      );
      expect(JSON.stringify(recordAuditLogMock.mock.calls[0])).not.toContain('Private internal moderation note');
      expect(JSON.stringify(recordAuditLogMock.mock.calls[0])).not.toContain('requested-but-ignored');
    },
  );
});
