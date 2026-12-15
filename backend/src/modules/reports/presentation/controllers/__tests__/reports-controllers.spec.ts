import 'reflect-metadata';
import { CallHandler, ConflictException, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { from, throwError } from 'rxjs';
import { AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { RESPONSE_MESSAGES } from '../../../../../shared/presentation/constants/response-messages.constant';
import { IRecordAdminAuditLogUseCase } from '../../../../admin/application/interfaces/admin-audit.use-cases.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../../admin/domain/enums/admin-audit.enums';
import { AUDIT_LOG_METADATA_KEY } from '../../../../admin/presentation/decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../../../admin/presentation/interceptors/admin-audit.interceptor';
import { ResolveReportDto } from '../../../application/dtos/admin-report.dto';
import { CreateReportDto } from '../../../application/dtos/create-report.dto';
import {
  IClaimReportUseCase,
  ICreateReportUseCase,
  IGetAdminReportDetailUseCase,
  IGetAdminReportsUseCase,
  IReleaseReportClaimUseCase,
  IResolveReportUseCase,
  ITakeoverReportClaimUseCase,
} from '../../../application/interfaces/report-use-cases.interface';
import { ReportResolutionDecision, ReportSanctionAction, ReportStatus } from '../../../domain/enums/report.enums';
import { AdminReportsController } from '../admin-reports.controller';
import { UserReportsController } from '../user-reports.controller';

describe('Report Controllers', () => {
  it('delegates createReport and returns APPENDED vs SUBMITTED message', async () => {
    const executeMock = jest.fn().mockResolvedValue({
      report: { id: 'rpt-1' },
      appendedToExisting: true,
      blockedUser: false,
    });
    const useCase: jest.Mocked<ICreateReportUseCase> = { execute: executeMock };
    const controller = new UserReportsController(useCase);

    const req = {
      user: { userId: 'user-1', email: 'u@example.com', role: 'USER' },
    } as AuthenticatedRequest;
    const dto = new CreateReportDto();

    const response = await controller.createReport(req, dto, []);
    expect(response.success).toBe(true);
    expect(response.message).toBe(RESPONSE_MESSAGES.REPORTS.APPENDED);
    expect(executeMock).toHaveBeenCalledWith({
      reporterId: 'user-1',
      dto,
      evidenceBuffers: [],
    });
  });

  it('delegates admin claim and resolve endpoints with Super Admin role flag', async () => {
    const getQueueMock: jest.Mocked<IGetAdminReportsUseCase> = { execute: jest.fn() };
    const getDetailMock: jest.Mocked<IGetAdminReportDetailUseCase> = { execute: jest.fn() };
    const claimExecuteMock = jest.fn().mockResolvedValue({ id: 'rpt-1' });
    const claimMock: jest.Mocked<IClaimReportUseCase> = { execute: claimExecuteMock };
    const releaseMock: jest.Mocked<IReleaseReportClaimUseCase> = { execute: jest.fn() };
    const takeoverMock: jest.Mocked<ITakeoverReportClaimUseCase> = { execute: jest.fn() };
    const resolveExecuteMock = jest.fn().mockResolvedValue({
      report: { id: 'rpt-1' },
      bulkClosedReportIds: [],
      appliedSanction: ReportSanctionAction.WARN,
    });
    const resolveMock: jest.Mocked<IResolveReportUseCase> = { execute: resolveExecuteMock };

    const controller = new AdminReportsController(
      getQueueMock,
      getDetailMock,
      claimMock,
      releaseMock,
      takeoverMock,
      resolveMock,
    );

    const req = {
      user: { userId: 'super-1', email: 's@example.com', role: AdminRole.SUPER_ADMIN },
    } as AuthenticatedRequest;

    const claimResponse = await controller.claimReport('rpt-1', req);
    expect(claimResponse.message).toBe(RESPONSE_MESSAGES.ADMIN.REPORTS.CLAIMED);
    expect(claimExecuteMock).toHaveBeenCalledWith({
      reportId: 'rpt-1',
      adminId: 'super-1',
      isSuperAdmin: true,
    });

    const resolveDto = new ResolveReportDto();
    resolveDto.decision = ReportResolutionDecision.SANCTION;
    resolveDto.actionTaken = ReportSanctionAction.WARN;
    resolveDto.moderationNote = 'Warning issued';

    const resolveResponse = await controller.resolveReport('rpt-1', req, resolveDto);
    expect(resolveResponse.message).toBe(RESPONSE_MESSAGES.ADMIN.REPORTS.SANCTION_APPLIED);
  });

  describe('AdminReportsController claim lifecycle audit logging', () => {
    const reflector = new Reflector();

    function getHandler(methodName: keyof AdminReportsController): (...args: never[]) => unknown {
      const descriptor = Object.getOwnPropertyDescriptor(AdminReportsController.prototype, methodName);
      return descriptor?.value as (...args: never[]) => unknown;
    }

    async function runIntercepted(
      interceptor: AdminAuditInterceptor,
      methodName: keyof AdminReportsController,
      req: Record<string, unknown>,
      invoke: () => Promise<unknown>,
    ): Promise<void> {
      const handler = getHandler(methodName);
      const context = {
        getHandler: () => handler,
        switchToHttp: () => ({ getRequest: () => req }),
      } as unknown as ExecutionContext;
      const next: CallHandler = { handle: () => from(invoke()) };

      await new Promise<void>((resolve, reject) => {
        interceptor.intercept(context, next).subscribe({
          error: (err: unknown) => setImmediate(() => reject(err instanceof Error ? err : new Error(String(err)))),
          complete: () => setImmediate(resolve),
        });
      });
    }

    it('records REPORT_CLAIMED, REPORT_RELEASED, and REPORT_TAKEN_OVER with distinct actions', async () => {
      const claimExecuteMock = jest.fn().mockResolvedValue({ id: 'rpt-10' });
      const releaseExecuteMock = jest.fn().mockResolvedValue({ id: 'rpt-10' });
      const takeoverExecuteMock = jest.fn().mockResolvedValue({ id: 'rpt-10' });

      const controller = new AdminReportsController(
        { execute: jest.fn() },
        { execute: jest.fn() },
        { execute: claimExecuteMock },
        { execute: releaseExecuteMock },
        { execute: takeoverExecuteMock },
        { execute: jest.fn() },
      );

      const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
      const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordAuditLogMock };
      const interceptor = new AdminAuditInterceptor(reflector, recordUseCase);

      const adminReq = {
        user: { userId: 'admin-1', email: 'admin@merge.test', role: AdminRole.ADMIN },
        params: { id: 'rpt-10' },
        ip: '203.0.113.10',
        headers: {},
      };
      const superReq = {
        user: { userId: 'super-1', email: 'super@merge.test', role: AdminRole.SUPER_ADMIN },
        params: { id: 'rpt-10' },
        ip: '203.0.113.11',
        headers: {},
      };

      await runIntercepted(interceptor, 'claimReport', adminReq, () =>
        controller.claimReport('rpt-10', adminReq as unknown as AuthenticatedRequest),
      );
      await runIntercepted(interceptor, 'releaseClaim', adminReq, () =>
        controller.releaseClaim('rpt-10', adminReq as unknown as AuthenticatedRequest),
      );
      await runIntercepted(interceptor, 'takeoverClaim', superReq, () =>
        controller.takeoverClaim('rpt-10', superReq as unknown as AuthenticatedRequest),
      );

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

    it('emits zero audit rows on claim contention, denied release/takeover, and missing IDs, and leaves reads undecorated', async () => {
      const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
      const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordAuditLogMock };
      const interceptor = new AdminAuditInterceptor(reflector, recordUseCase);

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
        () => Promise.resolve({ data: { id: '  ' } }),
      );

      expect(recordAuditLogMock).not.toHaveBeenCalled();
      expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getQueue'))).toBeUndefined();
      expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getDetail'))).toBeUndefined();
    });
  });

  describe('AdminReportsController resolution audit logging', () => {
    const reflector = new Reflector();

    function getHandler(methodName: keyof AdminReportsController): (...args: never[]) => unknown {
      const descriptor = Object.getOwnPropertyDescriptor(AdminReportsController.prototype, methodName);
      return descriptor?.value as (...args: never[]) => unknown;
    }

    it.each([
      {
        label: 'DISMISS_NO_VIOLATION with zero bulk closures',
        decision: ReportResolutionDecision.DISMISS_NO_VIOLATION,
        actionTaken: undefined,
        status: ReportStatus.DISMISSED_NO_VIOLATION,
        bulkClosedReportIds: [] as string[],
        expectedAction: AdminAuditAction.REPORT_DISMISSED,
        expectedMessage: RESPONSE_MESSAGES.ADMIN.REPORTS.DISMISSED_NO_VIOLATION,
      },
      {
        label: 'DISMISS_FALSE_OR_ABUSIVE with partial bulk closures',
        decision: ReportResolutionDecision.DISMISS_FALSE_OR_ABUSIVE,
        actionTaken: undefined,
        status: ReportStatus.DISMISSED_FALSE_OR_ABUSIVE,
        bulkClosedReportIds: ['sib-1'],
        expectedAction: AdminAuditAction.REPORT_DISMISSED,
        expectedMessage: RESPONSE_MESSAGES.ADMIN.REPORTS.DISMISSED_FALSE_OR_ABUSIVE,
      },
      {
        label: 'SANCTION WARN',
        decision: ReportResolutionDecision.SANCTION,
        actionTaken: ReportSanctionAction.WARN,
        status: ReportStatus.ACTIONED,
        bulkClosedReportIds: [] as string[],
        expectedAction: AdminAuditAction.REPORT_SANCTIONED,
        expectedMessage: RESPONSE_MESSAGES.ADMIN.REPORTS.SANCTION_APPLIED,
      },
      {
        label: 'SANCTION SUSPEND with multiple bulk closures',
        decision: ReportResolutionDecision.SANCTION,
        actionTaken: ReportSanctionAction.SUSPEND,
        status: ReportStatus.ACTIONED,
        bulkClosedReportIds: ['sib-2', 'sib-3'],
        expectedAction: AdminAuditAction.REPORT_SANCTIONED,
        expectedMessage: RESPONSE_MESSAGES.ADMIN.REPORTS.SANCTION_APPLIED,
      },
      {
        label: 'SANCTION BAN',
        decision: ReportResolutionDecision.SANCTION,
        actionTaken: ReportSanctionAction.BAN,
        status: ReportStatus.ACTIONED,
        bulkClosedReportIds: ['sib-4'],
        expectedAction: AdminAuditAction.REPORT_SANCTIONED,
        expectedMessage: RESPONSE_MESSAGES.ADMIN.REPORTS.SANCTION_APPLIED,
      },
    ])(
      'audits $label using returned resolution data and excludes moderationNote',
      async ({ decision, actionTaken, status, bulkClosedReportIds, expectedAction, expectedMessage }) => {
        const resolveExecuteMock = jest.fn().mockResolvedValue({
          report: { id: 'rpt-20', status },
          bulkClosedReportIds,
          appliedSanction: actionTaken ?? null,
        });

        const controller = new AdminReportsController(
          { execute: jest.fn() },
          { execute: jest.fn() },
          { execute: jest.fn() },
          { execute: jest.fn() },
          { execute: jest.fn() },
          { execute: resolveExecuteMock },
        );

        const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
        const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordAuditLogMock };
        const interceptor = new AdminAuditInterceptor(reflector, recordUseCase);

        const dto = new ResolveReportDto();
        dto.decision = decision;
        dto.actionTaken = actionTaken;
        dto.moderationNote = 'Private internal moderation note';
        dto.relatedReportIdsToClose = ['requested-but-ignored'];

        const req = {
          user: { userId: 'admin-9', email: 'admin9@merge.test', role: AdminRole.ADMIN },
          params: { id: 'rpt-20' },
          body: dto,
          ip: '203.0.113.20',
          headers: {},
        };

        const handler = getHandler('resolveReport');
        const context = {
          getHandler: () => handler,
          switchToHttp: () => ({ getRequest: () => req }),
        } as unknown as ExecutionContext;

        let capturedMessage = '';
        await new Promise<void>((resolve, reject) => {
          interceptor
            .intercept(context, {
              handle: () =>
                from(
                  controller.resolveReport('rpt-20', req as unknown as AuthenticatedRequest, dto).then((res) => {
                    capturedMessage = res.message;
                    return res;
                  }),
                ),
            })
            .subscribe({
              error: (err: unknown) => setImmediate(() => reject(err instanceof Error ? err : new Error(String(err)))),
              complete: () => setImmediate(resolve),
            });
        });

        expect(capturedMessage).toBe(expectedMessage);
        expect(recordAuditLogMock).toHaveBeenCalledWith(
          expect.objectContaining({
            adminId: 'admin-9',
            action: expectedAction,
            resourceType: AdminAuditResourceType.REPORT,
            resourceId: 'rpt-20',
            details: {
              decision: status,
              ...(actionTaken ? { sanction: actionTaken } : {}),
              bulkClosedReportIds,
              bulkClosedCount: bulkClosedReportIds.length,
            },
          }),
        );
        expect(JSON.stringify(recordAuditLogMock.mock.calls[0])).not.toContain('Private internal moderation note');
        expect(JSON.stringify(recordAuditLogMock.mock.calls[0])).not.toContain('requested-but-ignored');
      },
    );

    it('emits zero audit rows when resolution fails', async () => {
      const recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
      const recordUseCase: IRecordAdminAuditLogUseCase = { execute: recordAuditLogMock };
      const interceptor = new AdminAuditInterceptor(reflector, recordUseCase);

      const handler = getHandler('resolveReport');
      const context = {
        getHandler: () => handler,
        switchToHttp: () => ({
          getRequest: () => ({
            user: { userId: 'admin-9', email: 'admin9@merge.test' },
            params: { id: 'rpt-20' },
            ip: '127.0.0.1',
            headers: {},
          }),
        }),
      } as unknown as ExecutionContext;

      await new Promise<void>((resolve) => {
        interceptor
          .intercept(context, { handle: () => throwError(() => new ConflictException('Transaction failed')) })
          .subscribe({
            error: () => setImmediate(resolve),
          });
      });

      expect(recordAuditLogMock).not.toHaveBeenCalled();
    });
  });
});
