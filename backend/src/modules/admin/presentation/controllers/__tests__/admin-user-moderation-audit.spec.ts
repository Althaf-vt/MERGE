import { BadRequestException, CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { from, throwError } from 'rxjs';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { IAdminAuditFacade } from '../../../application/interfaces/admin-audit-facade.interface';
import { IGetAdminUserDetailsUseCase } from '../../../application/interfaces/get-admin-user-details.use-case.interface';
import { IGetAdminUsersUseCase } from '../../../application/interfaces/get-admin-users.use-case.interface';
import { IManageUserStatusUseCase } from '../../../application/interfaces/manage-user-status.use-case.interface';
import { AdminSuspensionUnitDto } from '../../../application/dtos/user-management.dto';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AUDIT_LOG_METADATA_KEY } from '../../decorators/audit-log.decorator';
import { AdminAuditInterceptor } from '../../interceptors/admin-audit.interceptor';
import { AdminUsersController } from '../admin-users.controller';

describe('AdminUsersController direct moderation audit logging', () => {
  const reflector = new Reflector();

  let suspendUserMock: jest.Mock;
  let banUserMock: jest.Mock;
  let manageUserStatusMock: IManageUserStatusUseCase;
  let controller: AdminUsersController;
  let recordAuditLogMock: jest.Mock;
  let interceptor: AdminAuditInterceptor;

  beforeEach(() => {
    suspendUserMock = jest.fn().mockResolvedValue(undefined);
    banUserMock = jest.fn().mockResolvedValue(undefined);
    manageUserStatusMock = {
      suspendUser: suspendUserMock,
      unsuspendUser: jest.fn().mockResolvedValue(undefined),
      banUser: banUserMock,
      unbanUser: jest.fn().mockResolvedValue(undefined),
    };
    const getUsersMock = { execute: jest.fn() } as unknown as IGetAdminUsersUseCase;
    const getUserDetailsMock = { execute: jest.fn() } as unknown as IGetAdminUserDetailsUseCase;

    controller = new AdminUsersController(manageUserStatusMock, getUsersMock, getUserDetailsMock);
    recordAuditLogMock = jest.fn().mockResolvedValue(undefined);
    const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: recordAuditLogMock };
    interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);
  });

  function getHandler(methodName: keyof AdminUsersController): (...args: never[]) => unknown {
    const descriptor = Object.getOwnPropertyDescriptor(AdminUsersController.prototype, methodName);
    return descriptor?.value as (...args: never[]) => unknown;
  }

  async function executeIntercepted(
    methodName: keyof AdminUsersController,
    req: Record<string, unknown>,
    invokeController: () => Promise<unknown>,
  ): Promise<void> {
    const handler = getHandler(methodName);
    const context = {
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = {
      handle: () => from(invokeController()),
    };

    await new Promise<void>((resolve, reject) => {
      interceptor.intercept(context, next).subscribe({
        error: (err: unknown) => {
          setImmediate(() => reject(err instanceof Error ? err : new Error(String(err))));
        },
        complete: () => {
          setImmediate(resolve);
        },
      });
    });
  }

  it('records USER_SUSPENDED under MODERATION with duration/unit and no raw reason', async () => {
    const req = {
      user: { userId: 'admin-1', email: 'admin@merge.test' },
      params: { id: 'user-target-1' },
      body: { duration: 48, unit: AdminSuspensionUnitDto.HOURS, reason: 'Private abuse reason' },
      ip: '203.0.113.5',
      headers: { 'user-agent': 'JestAgent/1.0' },
    };

    await executeIntercepted('suspendUser', req, () =>
      controller.suspendUser(
        'user-target-1',
        { duration: 48, unit: AdminSuspensionUnitDto.HOURS, reason: 'Private abuse reason' },
        req as unknown as AuthenticatedRequest,
      ),
    );

    expect(suspendUserMock).toHaveBeenCalledWith(
      'admin-1',
      'user-target-1',
      48,
      AdminSuspensionUnitDto.HOURS,
      'Private abuse reason',
    );
    expect(recordAuditLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        adminId: 'admin-1',
        adminEmail: 'admin@merge.test',
        action: AdminAuditAction.USER_SUSPENDED,
        resourceType: AdminAuditResourceType.MODERATION,
        resourceId: 'user-target-1',
        details: { duration: 48, unit: AdminSuspensionUnitDto.HOURS },
      }),
    );
    expect(JSON.stringify(recordAuditLogMock.mock.calls[0])).not.toContain('Private abuse reason');
  });

  it.each([
    {
      method: 'unsuspendUser' as const,
      expectedAction: AdminAuditAction.USER_UNSUSPENDED,
      invoke: (ctrl: AdminUsersController, req: AuthenticatedRequest) =>
        ctrl.unsuspendUser('user-target-2', { reason: 'Appeal accepted' }, req),
    },
    {
      method: 'banUser' as const,
      expectedAction: AdminAuditAction.USER_BANNED,
      invoke: (ctrl: AdminUsersController, req: AuthenticatedRequest) =>
        ctrl.banUser('user-target-2', { reason: 'Severe violation' }, req),
    },
    {
      method: 'unbanUser' as const,
      expectedAction: AdminAuditAction.USER_UNBANNED,
      invoke: (ctrl: AdminUsersController, req: AuthenticatedRequest) =>
        ctrl.unbanUser('user-target-2', { reason: 'Error corrected' }, req),
    },
  ])(
    'records $expectedAction under MODERATION with no raw reason on $method',
    async ({ method, expectedAction, invoke }) => {
      const req = {
        user: { userId: 'admin-2', email: 'mod@merge.test' },
        params: { id: 'user-target-2' },
        body: { reason: 'Confidential moderation note' },
        ip: '203.0.113.6',
        headers: {},
      };

      await executeIntercepted(method, req, () => invoke(controller, req as unknown as AuthenticatedRequest));

      expect(recordAuditLogMock).toHaveBeenCalledWith(
        expect.objectContaining({
          adminId: 'admin-2',
          adminEmail: 'mod@merge.test',
          action: expectedAction,
          resourceType: AdminAuditResourceType.MODERATION,
          resourceId: 'user-target-2',
          details: undefined,
        }),
      );
      expect(JSON.stringify(recordAuditLogMock.mock.calls[0])).not.toContain('Confidential moderation note');
    },
  );

  it('does not record an audit row when the moderation operation fails', async () => {
    banUserMock.mockRejectedValueOnce(new BadRequestException('Already banned'));
    const handler = getHandler('banUser');
    const context = {
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: 'admin-1', email: 'admin@merge.test' },
          params: { id: 'user-target-3' },
          body: { reason: 'Duplicate ban' },
          ip: '127.0.0.1',
          headers: {},
        }),
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = {
      handle: () => throwError(() => new BadRequestException('Already banned')),
    };

    await new Promise<void>((resolve) => {
      interceptor.intercept(context, next).subscribe({
        error: () => setImmediate(resolve),
      });
    });

    expect(recordAuditLogMock).not.toHaveBeenCalled();
  });

  it('leaves read endpoints undecorated', () => {
    expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('listUsers'))).toBeUndefined();
    expect(reflector.get(AUDIT_LOG_METADATA_KEY, getHandler('getUserDetails'))).toBeUndefined();
  });
});
