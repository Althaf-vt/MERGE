import { Test, TestingModule } from '@nestjs/testing';
import { AdminPermission, AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { AdminAggregate } from '../../../domain/entities/admin.entity';
import { AdminStatus } from '../../../domain/enums/admin.enums';
import { ADMIN_REPOSITORY } from '../../../domain/interfaces/admin-repository.interface';
import {
  CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE,
  GET_ASSIGNABLE_SUPPORT_ADMINS_USE_CASE,
  GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE,
  GET_SUPPORT_SUPERVISOR_RECIPIENTS_USE_CASE,
} from '../../interfaces/admin-facade-use-cases.interface';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportSupervisorRecipientFacade,
} from '../../interfaces/admin-support-facade.interface';
import { AdminSupportFacade } from '../../services/admin-support.facade';
import { GetSupportSupervisorRecipientsUseCase } from '../get-support-supervisor-recipients.use-case';

function makeAdmin(
  id: string,
  permissions: AdminPermission[],
  role: AdminRole = AdminRole.ADMIN,
  status: AdminStatus = AdminStatus.ACTIVE,
): AdminAggregate {
  return new AdminAggregate({
    id,
    email: new EmailVO(`${id}@example.com`),
    fullName: 'Support Admin',
    status,
    role,
    permissions,
    isAvailableForSupport: false,
  });
}

describe('Admin Support supervisor recipients', () => {
  const findActiveAdmins = jest.fn<Promise<AdminAggregate[]>, []>();
  let module: TestingModule;
  let facade: IAdminSupportSupervisorRecipientFacade;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      providers: [
        { provide: ADMIN_SUPPORT_FACADE, useClass: AdminSupportFacade },
        { provide: GET_SUPPORT_SUPERVISOR_RECIPIENTS_USE_CASE, useClass: GetSupportSupervisorRecipientsUseCase },
        { provide: GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE, useValue: { execute: jest.fn() } },
        { provide: GET_ASSIGNABLE_SUPPORT_ADMINS_USE_CASE, useValue: { execute: jest.fn() } },
        { provide: CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE, useValue: { execute: jest.fn() } },
        { provide: ADMIN_REPOSITORY, useValue: { findActiveAdmins } },
      ],
    }).compile();
    facade = module.get<IAdminSupportSupervisorRecipientFacade>(ADMIN_SUPPORT_FACADE);
  });

  beforeEach(() => findActiveAdmins.mockReset());

  afterAll(async () => module.close());

  it('returns only IDs and email addresses for active supervisors even when they are off duty', async () => {
    findActiveAdmins.mockResolvedValue([
      makeAdmin('supervisor', [AdminPermission.SUPPORT_ASSIGN]),
      makeAdmin('super-admin', [], AdminRole.SUPER_ADMIN),
      makeAdmin('agent', [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE]),
    ]);

    await expect(facade.getSupportSupervisorRecipients(false)).resolves.toEqual([
      { id: 'supervisor', email: 'supervisor@example.com' },
      { id: 'super-admin', email: 'super-admin@example.com' },
    ]);
  });

  it('requires safety review and supervisor authority for regular admins and honors Super Admin oversight', async () => {
    findActiveAdmins.mockResolvedValue([
      makeAdmin('supervisor', [AdminPermission.SUPPORT_ASSIGN]),
      makeAdmin('safety-agent', [AdminPermission.SUPPORT_SAFETY_REVIEW]),
      makeAdmin('safety-supervisor', [AdminPermission.SUPPORT_ASSIGN, AdminPermission.SUPPORT_SAFETY_REVIEW]),
      makeAdmin('super-admin', [], AdminRole.SUPER_ADMIN),
    ]);

    await expect(facade.getSupportSupervisorRecipients(true)).resolves.toEqual([
      { id: 'safety-supervisor', email: 'safety-supervisor@example.com' },
      { id: 'super-admin', email: 'super-admin@example.com' },
    ]);
  });

  it.each([AdminStatus.INVITED, AdminStatus.SUSPENDED, AdminStatus.DEACTIVATED])(
    'excludes a %s Super Admin even if the repository returns the record',
    async (status) => {
      findActiveAdmins.mockResolvedValue([makeAdmin('inactive', [], AdminRole.SUPER_ADMIN, status)]);

      await expect(facade.getSupportSupervisorRecipients(false)).resolves.toEqual([]);
      await expect(facade.getSupportSupervisorRecipients(true)).resolves.toEqual([]);
    },
  );

  it('reads live permissions on each lookup', async () => {
    const admin = makeAdmin('supervisor', [AdminPermission.SUPPORT_ASSIGN]);
    findActiveAdmins.mockResolvedValue([admin]);
    await expect(facade.getSupportSupervisorRecipients(false)).resolves.toHaveLength(1);

    admin.assignPermissions([]);
    await expect(facade.getSupportSupervisorRecipients(false)).resolves.toEqual([]);
    expect(findActiveAdmins).toHaveBeenCalledTimes(2);
  });
});
