import { AdminPermission, AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { AdminAggregate } from '../../../domain/entities/admin.entity';
import { AdminStatus } from '../../../domain/enums/admin.enums';
import { CheckSupportAdminAuthorizationUseCase } from '../admin-facade.use-cases';

const adminId = '507f1f77bcf86cd799439011';

function makeAdmin(
  permissions: AdminPermission[],
  role: AdminRole = AdminRole.ADMIN,
  status: AdminStatus = AdminStatus.ACTIVE,
): AdminAggregate {
  return new AdminAggregate({
    id: adminId,
    email: new EmailVO('admin@example.com'),
    fullName: 'Support Admin',
    role,
    status,
    permissions,
  });
}

describe('CheckSupportAdminAuthorizationUseCase', () => {
  const findByIds = jest.fn<Promise<AdminAggregate[]>, [string[]]>();
  const useCase = new CheckSupportAdminAuthorizationUseCase({ findByIds });

  beforeEach(() => {
    findByIds.mockReset();
  });

  it('denies an unknown admin', async () => {
    findByIds.mockResolvedValue([]);

    await expect(useCase.execute({ adminId, requiredPermissions: [] })).resolves.toBe(false);
    expect(findByIds).toHaveBeenCalledWith([adminId]);
  });

  it.each([AdminStatus.INVITED, AdminStatus.SUSPENDED, AdminStatus.DEACTIVATED])(
    'denies an admin with status %s even when no permissions are requested',
    async (status) => {
      findByIds.mockResolvedValue([makeAdmin([], AdminRole.SUPER_ADMIN, status)]);

      await expect(useCase.execute({ adminId, requiredPermissions: [] })).resolves.toBe(false);
    },
  );

  it('uses live permissions for a supervisor check', async () => {
    const admin = makeAdmin([AdminPermission.SUPPORT_ASSIGN]);
    findByIds.mockResolvedValue([admin]);
    const query = { adminId, requiredPermissions: [AdminPermission.SUPPORT_ASSIGN] };

    await expect(useCase.execute(query)).resolves.toBe(true);
    admin.assignPermissions([]);
    await expect(useCase.execute(query)).resolves.toBe(false);
    expect(findByIds).toHaveBeenCalledTimes(2);
  });

  it('honors the Super Admin override while requiring an explicit safety review grant for assignment', async () => {
    findByIds.mockResolvedValue([makeAdmin([], AdminRole.SUPER_ADMIN)]);
    const override = { adminId, requiredPermissions: [AdminPermission.SUPPORT_ASSIGN] };
    const safetyAssignment = { adminId, requiredPermissions: [AdminPermission.SUPPORT_SAFETY_REVIEW] };

    await expect(useCase.execute(override)).resolves.toBe(true);
    await expect(useCase.execute(safetyAssignment)).resolves.toBe(false);
    findByIds.mockResolvedValue([makeAdmin([AdminPermission.SUPPORT_SAFETY_REVIEW], AdminRole.SUPER_ADMIN)]);
    await expect(useCase.execute(safetyAssignment)).resolves.toBe(true);
  });

  it('requires availability when checking whether to reattach a ticket', async () => {
    const permissions = [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE];
    const admin = makeAdmin(permissions);
    findByIds.mockResolvedValue([admin]);
    const query = { adminId, requiredPermissions: permissions };

    await expect(useCase.execute(query)).resolves.toBe(true);
    await expect(useCase.execute({ ...query, requireAvailability: true })).resolves.toBe(false);
    admin.setSupportAvailability(true);
    await expect(useCase.execute({ ...query, requireAvailability: true })).resolves.toBe(true);
    const requiredPermissions = [...permissions, AdminPermission.SUPPORT_SAFETY_REVIEW];
    await expect(useCase.execute({ ...query, requiredPermissions, requireAvailability: true })).resolves.toBe(false);
  });

  it('grants all permissions including SUPPORT_SAFETY_REVIEW when promoted to or assigned as SUPER_ADMIN', async () => {
    const admin = makeAdmin([]);
    admin.changeRole(AdminRole.SUPER_ADMIN);
    findByIds.mockResolvedValue([admin]);

    await expect(
      useCase.execute({ adminId, requiredPermissions: [AdminPermission.SUPPORT_SAFETY_REVIEW] }),
    ).resolves.toBe(true);

    admin.assignPermissions([]);
    expect(admin.permissions).toContain(AdminPermission.SUPPORT_SAFETY_REVIEW);
  });
});
