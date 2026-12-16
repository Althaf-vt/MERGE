import { CallHandler, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { INTERCEPTORS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { from, throwError } from 'rxjs';
import { IAdminAuditFacade } from '../../../application/interfaces/admin-audit-facade.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AUDIT_LOG_METADATA_KEY } from '../../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../interceptors/admin-audit.interceptor';
import { AuditLumenManualTrigger, UseAdminLumenAudit } from '../admin-lumen-http.contract';

@UseAdminLumenAudit()
class AdminLumenHttpFixture {
  getRecommendations(): void {}

  getActivity(): void {}

  getAnalytics(): void {}

  @AuditLumenManualTrigger()
  triggerForUser(): void {}
}

describe('Admin Lumen HTTP contract', () => {
  const reflector = new Reflector();

  function getHandler(methodName: keyof AdminLumenHttpFixture): (...args: never[]) => unknown {
    const descriptor = Object.getOwnPropertyDescriptor(AdminLumenHttpFixture.prototype, methodName);
    return descriptor?.value as (...args: never[]) => unknown;
  }

  it('attaches AdminAuditInterceptor and leaves read handlers undecorated', () => {
    expect(reflector.get(INTERCEPTORS_METADATA, AdminLumenHttpFixture)).toEqual([AdminAuditInterceptor]);
    expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getRecommendations'))).toBeUndefined();
    expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getActivity'))).toBeUndefined();
    expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getAnalytics'))).toBeUndefined();
  });

  it.each([
    { triggered: true, reason: 'generated', recommendationId: 'rec-2' },
    { triggered: false, reason: 'globally_disabled', recommendationId: null },
    { triggered: false, reason: 'ineligible', recommendationId: null },
    { triggered: false, reason: 'dormant', recommendationId: null },
    { triggered: false, reason: 'quota_reached', recommendationId: null },
    { triggered: false, reason: 'backlog_full', recommendationId: null },
    { triggered: false, reason: 'no_eligible_candidate', recommendationId: null },
    { triggered: false, reason: 'profile_unavailable', recommendationId: null },
    { triggered: false, reason: 'slot_already_claimed', recommendationId: null },
    { triggered: false, reason: 'duplicate_candidate', recommendationId: null },
  ])(
    'records LUMEN_MANUAL_TRIGGERED for $reason (triggered=$triggered)',
    async ({ triggered, reason, recommendationId }) => {
      const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
      const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
      const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);

      const handler = getHandler('triggerForUser');
      const context = {
        getHandler: () => handler,
        switchToHttp: () => ({
          getRequest: () => ({
            user: { userId: 'admin-5', email: 'admin5@merge.test' },
            params: { userId: 'user-target-9' },
            ip: '203.0.113.50',
            headers: {},
          }),
        }),
      } as unknown as ExecutionContext;

      const next: CallHandler = {
        handle: () => from(Promise.resolve({ data: { triggered, reason, recommendationId } })),
      };

      await new Promise<void>((resolve, reject) => {
        interceptor.intercept(context, next).subscribe({
          error: (err: unknown) => setImmediate(() => reject(err instanceof Error ? err : new Error(String(err)))),
          complete: () => setImmediate(resolve),
        });
      });

      expect(recordAuditLogMock).toHaveBeenCalledWith(
        expect.objectContaining({
          adminId: 'admin-5',
          action: AdminAuditAction.LUMEN_MANUAL_TRIGGERED,
          resourceType: AdminAuditResourceType.LUMEN,
          resourceId: 'user-target-9',
          details: {
            triggered,
            reasonCode: reason,
            recommendationId,
          },
        }),
      );
    },
  );

  it('emits zero audit rows on thrown errors or missing userId', async () => {
    const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
    const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
    const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);

    const handler = getHandler('triggerForUser');
    const errorContext = {
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: 'admin-5' },
          params: { userId: 'user-target-9' },
          ip: '127.0.0.1',
          headers: {},
        }),
      }),
    } as unknown as ExecutionContext;

    await new Promise<void>((resolve) => {
      interceptor
        .intercept(errorContext, { handle: () => throwError(() => new ForbiddenException('Insufficient permissions')) })
        .subscribe({
          error: () => setImmediate(resolve),
        });
    });

    const missingTargetContext = {
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: 'admin-5' },
          params: { userId: '   ' },
          ip: '127.0.0.1',
          headers: {},
        }),
      }),
    } as unknown as ExecutionContext;

    await new Promise<void>((resolve) => {
      interceptor
        .intercept(missingTargetContext, {
          handle: () =>
            from(Promise.resolve({ data: { triggered: false, reason: 'ineligible', recommendationId: null } })),
        })
        .subscribe({
          complete: () => setImmediate(resolve),
        });
    });

    expect(recordAuditLogMock).not.toHaveBeenCalled();
  });
});
