import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SYSTEM_SETTINGS_FACADE } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../../domain/constants/support-error-messages.constant';
import { SupportAgentWorkload } from '../../../domain/entities/support-agent-workload.entity';
import { SUPPORT_AGENT_WORKLOAD_REPOSITORY } from '../../../domain/interfaces/support-workload-pool-repository.interface';
import { GetAdminSupportWorkloadUseCase } from '../get-admin-support-workload.use-case';

describe('GetAdminSupportWorkloadUseCase', () => {
  it('returns current workload, capacity, and live availability for support admins', async () => {
    const admins = {
      isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true),
      getAssignableSupportAdmins: jest.fn().mockResolvedValue([
        { id: 'admin-1', isAvailableForSupport: true },
        { id: 'admin-2', isAvailableForSupport: false },
      ]),
    };
    const settings = { getSupportPolicy: jest.fn().mockResolvedValue({ supportMaxActiveTicketsPerAdmin: 10 }) };
    const workload = SupportAgentWorkload.restore({
      ...SupportAgentWorkload.create('admin-1').toJSON(),
      activeCount: 3,
    });
    const workloads = { findByAdminIds: jest.fn().mockResolvedValue([workload]) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAdminSupportWorkloadUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: admins },
        { provide: SYSTEM_SETTINGS_FACADE, useValue: settings },
        { provide: SUPPORT_AGENT_WORKLOAD_REPOSITORY, useValue: workloads },
      ],
    }).compile();

    await expect(moduleRef.get(GetAdminSupportWorkloadUseCase).execute('supervisor-1')).resolves.toEqual([
      { adminId: 'admin-1', activeCount: 3, maxCapacity: 10, isAvailableForSupport: true },
      { adminId: 'admin-2', activeCount: 0, maxCapacity: 10, isAvailableForSupport: false },
    ]);
    expect(admins.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'supervisor-1',
      requiredPermissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_ASSIGN],
    });
    expect(workloads.findByAdminIds).toHaveBeenCalledWith(['admin-1', 'admin-2']);
  });

  it('rejects users without supervisor workload permission', async () => {
    const admins = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(false) };
    const workloads = { findByAdminIds: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAdminSupportWorkloadUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: admins },
        { provide: SYSTEM_SETTINGS_FACADE, useValue: { getSupportPolicy: jest.fn() } },
        { provide: SUPPORT_AGENT_WORKLOAD_REPOSITORY, useValue: workloads },
      ],
    }).compile();

    await expect(moduleRef.get(GetAdminSupportWorkloadUseCase).execute('admin-1')).rejects.toMatchObject({
      message: SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN,
    });
    expect(workloads.findByAdminIds).not.toHaveBeenCalled();
  });
});
