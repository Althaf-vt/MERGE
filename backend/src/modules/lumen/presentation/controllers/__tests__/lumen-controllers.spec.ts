import { CallHandler, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { from, throwError } from 'rxjs';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { RESPONSE_MESSAGES } from '../../../../../shared/presentation/constants/response-messages.constant';
import { IRecordAdminAuditLogUseCase } from '../../../../admin/application/interfaces/admin-audit.use-cases.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../../admin/domain/enums/admin-audit.enums';
import { AUDIT_LOG_METADATA_KEY } from '../../../../admin/presentation/decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../../../admin/presentation/interceptors/admin-audit.interceptor';
import { AdminLumenController } from '../admin-lumen.controller';
import { LumenController } from '../lumen.controller';

describe('Lumen controllers', () => {
  it('LumenController delegates user endpoints and returns ApiResponse with RESPONSE_MESSAGES', async () => {
    const toggleMock = jest.fn().mockResolvedValue({ lumenEnabled: true, dailyMatchHours: [10] });
    const feedMock = jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
    const detailMock = jest.fn().mockResolvedValue({ recommendation: { id: 'rec-1' }, candidate: null });
    const approveMock = jest
      .fn()
      .mockResolvedValue({ recommendation: { id: 'rec-1' }, connectionId: 'c1', isMatch: true });
    const discardMock = jest.fn().mockResolvedValue({ recommendation: { id: 'rec-1' } });

    const controller = new LumenController(
      { execute: toggleMock },
      { execute: feedMock },
      { execute: detailMock },
      { execute: approveMock },
      { execute: discardMock },
    );

    const req = { user: { userId: 'user-1' } } as AuthenticatedRequest;

    const toggleRes = await controller.toggleLumen(req, { enabled: true });
    expect(toggleMock).toHaveBeenCalledWith('user-1', { enabled: true });
    expect(toggleRes.message).toBe(RESPONSE_MESSAGES.LUMEN.ENABLED);

    const feedRes = await controller.getRecommendations(req, {});
    expect(feedMock).toHaveBeenCalledWith('user-1', {});
    expect(feedRes.message).toBe(RESPONSE_MESSAGES.LUMEN.RECOMMENDATIONS_FETCHED);

    const detailRes = await controller.getRecommendationDetail(req, 'rec-1');
    expect(detailMock).toHaveBeenCalledWith('user-1', 'rec-1');
    expect(detailRes.message).toBe(RESPONSE_MESSAGES.LUMEN.RECOMMENDATION_FETCHED);

    const approveRes = await controller.approveRecommendation(req, 'rec-1', { editedMessage: 'Hey!' });
    expect(approveMock).toHaveBeenCalledWith('user-1', 'rec-1', { editedMessage: 'Hey!' });
    expect(approveRes.message).toBe(RESPONSE_MESSAGES.LUMEN.MUTUAL_MATCH);

    const discardRes = await controller.discardRecommendation(req, 'rec-1');
    expect(discardMock).toHaveBeenCalledWith('user-1', 'rec-1');
    expect(discardRes.message).toBe(RESPONSE_MESSAGES.LUMEN.DISCARDED);
  });

  it('AdminLumenController delegates admin endpoints and returns ApiResponse with RESPONSE_MESSAGES', async () => {
    const recsMock = jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
    const activityMock = jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
    const analyticsMock = jest.fn().mockResolvedValue({ totalRecommendations: 0, eventBreakdown: [] });
    const triggerMock = jest
      .fn()
      .mockResolvedValue({ triggered: true, reason: 'generated', recommendationId: 'rec-2' });

    const controller = new AdminLumenController(
      { execute: recsMock },
      { execute: activityMock },
      { execute: analyticsMock },
      { execute: triggerMock },
    );

    const recsRes = await controller.getRecommendations({});
    expect(recsMock).toHaveBeenCalledWith({});
    expect(recsRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.RECOMMENDATIONS_FETCHED);

    const activityRes = await controller.getActivity({});
    expect(activityMock).toHaveBeenCalledWith({});
    expect(activityRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.ACTIVITY_FETCHED);

    const analyticsRes = await controller.getAnalytics();
    expect(analyticsMock).toHaveBeenCalled();
    expect(analyticsRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.ANALYTICS_FETCHED);

    const triggerRes = await controller.triggerForUser('user-9');
    expect(triggerMock).toHaveBeenCalledWith('user-9');
    expect(triggerRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.TRIGGERED);
  });

  describe('AdminLumenController manual trigger audit logging', () => {
    const reflector = new Reflector();

    function getHandler(methodName: keyof AdminLumenController): (...args: never[]) => unknown {
      const descriptor = Object.getOwnPropertyDescriptor(AdminLumenController.prototype, methodName);
      return descriptor?.value as (...args: never[]) => unknown;
    }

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
        const triggerMock = jest.fn().mockResolvedValue({ triggered, reason, recommendationId });
        const controller = new AdminLumenController(
          { execute: jest.fn() },
          { execute: jest.fn() },
          { execute: jest.fn() },
          { execute: triggerMock },
        );

        const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
        const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordAuditLogMock };
        const interceptor = new AdminAuditInterceptor(reflector, recordUseCase);

        const req = {
          user: { userId: 'admin-5', email: 'admin5@merge.test' },
          params: { userId: 'user-target-9' },
          ip: '203.0.113.50',
          headers: {},
        };

        const handler = getHandler('triggerForUser');
        const context = {
          getHandler: () => handler,
          switchToHttp: () => ({ getRequest: () => req }),
        } as unknown as ExecutionContext;

        const next: CallHandler = { handle: () => from(controller.triggerForUser('user-target-9')) };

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

    it('emits zero audit rows on thrown errors or missing userId and leaves read endpoints undecorated', async () => {
      const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
      const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordAuditLogMock };
      const interceptor = new AdminAuditInterceptor(reflector, recordUseCase);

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
          .intercept(errorContext, {
            handle: () => throwError(() => new ForbiddenException('Insufficient permissions')),
          })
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
      expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getRecommendations'))).toBeUndefined();
      expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getActivity'))).toBeUndefined();
      expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getAnalytics'))).toBeUndefined();
    });
  });
});
