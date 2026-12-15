import { Controller, Module } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { Test, TestingModule } from '@nestjs/testing';
import { AdminPermission, AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { TOKEN_SERVICE } from '../../../../../shared/domain/interfaces/token-service.interface';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { JwtPayload } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ADMIN_SESSION_AUTHORIZATION_FACADE } from '../../../application/interfaces/admin-session-authorization-facade.interface';
import { AUTHORIZE_ADMIN_SESSION_USE_CASE } from '../../../application/interfaces/authorize-admin-session.use-case.interface';
import { AdminSessionAuthorizationFacade } from '../../../application/services/admin-session-authorization.facade';
import { AuthorizeAdminSessionUseCase } from '../../../application/use-cases/authorize-admin-session.use-case';
import { ADMIN_ERROR_MESSAGES } from '../../../domain/constants/admin-error-messages.constant';
import { AdminAggregate } from '../../../domain/entities/admin.entity';
import { AdminStatus } from '../../../domain/enums/admin.enums';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, AdminLiveRbacSnapshot } from '../../../domain/interfaces/admin-session.interface';
import { AdminSessionGuard } from '../../../infrastructure/security/guards/admin-session.guard';
import { UseAdminSessionAndRolesSecurity } from '../admin-http-security.contract';

const adminId = 'admin-id';
const sessionId = 'session-id';
const adminEmail = 'admin@example.com';
const activeRbacSnapshot: AdminLiveRbacSnapshot = {
  status: AdminStatus.ACTIVE,
  role: AdminRole.SUPER_ADMIN,
  permissions: [AdminPermission.SUPPORT_VIEW],
};

const adminRepository = {
  findById: jest.fn<ReturnType<IAdminRepository['findById']>, [string]>(),
};
const sessionService = {
  validateSession: jest.fn<Promise<boolean>, [string, string]>(),
  getRbacSnapshot: jest.fn<Promise<AdminLiveRbacSnapshot | null>, [string]>(),
  setRbacSnapshot: jest.fn<Promise<void>, [string, AdminLiveRbacSnapshot]>(),
};

@Module({
  providers: [
    { provide: ADMIN_REPOSITORY, useValue: adminRepository },
    { provide: ADMIN_SESSION_SERVICE, useValue: sessionService },
    { provide: AUTHORIZE_ADMIN_SESSION_USE_CASE, useClass: AuthorizeAdminSessionUseCase },
    { provide: ADMIN_SESSION_AUTHORIZATION_FACADE, useClass: AdminSessionAuthorizationFacade },
  ],
  exports: [ADMIN_SESSION_AUTHORIZATION_FACADE],
})
class AdminAuthorizationFixtureModule {}

@Controller()
@UseAdminSessionAndRolesSecurity()
class ProtectedFixtureController {}

@Module({
  imports: [AdminAuthorizationFixtureModule],
  controllers: [ProtectedFixtureController],
  providers: [{ provide: TOKEN_SERVICE, useValue: {} }],
})
class ProtectedFixtureModule {}

function createPayload(): JwtPayload {
  return { userId: adminId, sessionId, email: adminEmail, role: AdminRole.ADMIN, permissions: [] };
}

describe('Admin session authorization across Nest modules', () => {
  let testingModule: TestingModule;
  let guard: AdminSessionGuard;

  beforeAll(async () => {
    testingModule = await Test.createTestingModule({ imports: [ProtectedFixtureModule] }).compile();
    guard = testingModule.select(ProtectedFixtureModule).get(AdminSessionGuard, { strict: true });
  });

  beforeEach(() => {
    jest.resetAllMocks();
    sessionService.validateSession.mockResolvedValue(true);
  });

  afterAll(async () => {
    await testingModule?.close();
  });

  it('uses cached RBAC claims to replace the claims from the token', async () => {
    sessionService.getRbacSnapshot.mockResolvedValue(activeRbacSnapshot);
    const user = createPayload();

    await expect(guard.canActivate(new ExecutionContextHost([{ user }]))).resolves.toBe(true);

    expect(sessionService.validateSession).toHaveBeenCalledWith(adminId, sessionId);
    expect(adminRepository.findById).not.toHaveBeenCalled();
    expect(user.role).toBe(activeRbacSnapshot.role);
    expect(user.permissions).toEqual(activeRbacSnapshot.permissions);
    expect(user.permissions).not.toBe(activeRbacSnapshot.permissions);
  });

  it('reads RBAC claims from the Admin repository and fills the cache on a miss', async () => {
    sessionService.getRbacSnapshot.mockResolvedValue(null);
    adminRepository.findById.mockResolvedValue(
      new AdminAggregate({
        id: adminId,
        email: new EmailVO(adminEmail),
        fullName: 'Test Admin',
        ...activeRbacSnapshot,
      }),
    );
    const user = createPayload();

    await expect(guard.canActivate(new ExecutionContextHost([{ user }]))).resolves.toBe(true);

    expect(adminRepository.findById).toHaveBeenCalledWith(adminId);
    expect(sessionService.setRbacSnapshot).toHaveBeenCalledWith(adminId, activeRbacSnapshot);
    expect(user.role).toBe(activeRbacSnapshot.role);
    expect(user.permissions).toEqual(activeRbacSnapshot.permissions);
  });

  it('rejects requests without a session ID', async () => {
    const user = createPayload();
    delete user.sessionId;

    await expect(guard.canActivate(new ExecutionContextHost([{ user }]))).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      message: ADMIN_ERROR_MESSAGES.AUTH_CONTEXT_MISSING,
    });
    expect(sessionService.validateSession).not.toHaveBeenCalled();
  });

  it('rejects expired or revoked sessions before reading RBAC claims', async () => {
    sessionService.validateSession.mockResolvedValue(false);

    await expect(guard.canActivate(new ExecutionContextHost([{ user: createPayload() }]))).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      message: ADMIN_ERROR_MESSAGES.SESSION_EXPIRED_OR_TERMINATED,
    });
    expect(sessionService.getRbacSnapshot).not.toHaveBeenCalled();
  });

  it('rejects a valid session whose Admin account no longer exists', async () => {
    sessionService.getRbacSnapshot.mockResolvedValue(null);
    adminRepository.findById.mockResolvedValue(null);

    await expect(guard.canActivate(new ExecutionContextHost([{ user: createPayload() }]))).rejects.toMatchObject({
      code: ErrorCode.UNAUTHORIZED,
      message: ADMIN_ERROR_MESSAGES.ACCOUNT_INACTIVE_OR_DELETED,
    });
    expect(sessionService.setRbacSnapshot).not.toHaveBeenCalled();
  });

  it.each([AdminStatus.SUSPENDED, AdminStatus.DEACTIVATED, AdminStatus.INVITED])(
    'denies a valid session for a %s Admin account',
    async (status) => {
      sessionService.getRbacSnapshot.mockResolvedValue({ ...activeRbacSnapshot, status });
      const user = createPayload();

      await expect(guard.canActivate(new ExecutionContextHost([{ user }]))).rejects.toMatchObject({
        code: ErrorCode.FORBIDDEN,
        message: ADMIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED_OR_DEACTIVATED,
      });
      expect(user.role).toBe(AdminRole.ADMIN);
      expect(user.permissions).toEqual([]);
    },
  );
});
