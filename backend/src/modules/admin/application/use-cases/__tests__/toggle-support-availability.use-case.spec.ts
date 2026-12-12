import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AdminPermission, AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_AVAILABILITY_CHANGED } from '../../../../../shared/domain/events/admin-support-events.contract';
import { DOMAIN_EVENT_PUBLISHER } from '../../../../../shared/domain/events/domain-event-publisher.interface';
import { PRIVATE_S3_STORAGE_SERVICE } from '../../../../../shared/domain/interfaces/private-s3-storage.interface';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { AdminAggregate } from '../../../domain/entities/admin.entity';
import { AdminStatus } from '../../../domain/enums/admin.enums';
import { ADMIN_REPOSITORY } from '../../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, AdminLiveRbacSnapshot } from '../../../domain/interfaces/admin-session.interface';
import { ToggleSupportAvailabilityUseCase } from '../toggle-support-availability.use-case';
import { UpdateAdminUseCase } from '../update-admin.use-case';

describe('ToggleSupportAvailabilityUseCase', () => {
  const adminId = '507f1f77bcf86cd799439011';
  const findById = jest.fn<Promise<AdminAggregate | null>, [string]>();
  const save = jest.fn<Promise<AdminAggregate | null>, [AdminAggregate]>();
  const publish = jest.fn().mockResolvedValue(undefined);
  let module: TestingModule;
  let useCase: ToggleSupportAvailabilityUseCase;

  function admin(
    isAvailableForSupport: boolean,
    permissions: AdminPermission[] = [],
    role: AdminRole = AdminRole.SUPER_ADMIN,
  ): AdminAggregate {
    return new AdminAggregate({
      id: adminId,
      email: new EmailVO('admin@example.com'),
      role,
      status: AdminStatus.ACTIVE,
      permissions,
      fullName: 'Admin fixture',
      isAvailableForSupport,
    });
  }

  beforeAll(async () => {
    module = await Test.createTestingModule({
      providers: [
        ToggleSupportAvailabilityUseCase,
        { provide: ADMIN_REPOSITORY, useValue: { findById, saveSupportAvailabilityChange: save } },
        { provide: PRIVATE_S3_STORAGE_SERVICE, useValue: {} },
        { provide: DOMAIN_EVENT_PUBLISHER, useValue: { publish } },
      ],
    }).compile();
    useCase = module.get(ToggleSupportAvailabilityUseCase);
  });
  afterAll(async () => module.close());
  beforeEach(() => {
    jest.clearAllMocks();
    findById.mockReset().mockResolvedValue(admin(false));
    save.mockReset().mockImplementation((changed) => Promise.resolve(changed));
    publish.mockReset().mockResolvedValue(undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([true, false])('publishes the committed availability value %s', async (isAvailable) => {
    findById.mockResolvedValue(admin(!isAvailable));
    save.mockImplementationOnce((changed) => {
      expect(publish).not.toHaveBeenCalled();
      return Promise.resolve(changed);
    });
    await expect(useCase.execute(adminId, { isAvailable })).resolves.toMatchObject({
      isAvailableForSupport: isAvailable,
    });
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: ADMIN_SUPPORT_AVAILABILITY_CHANGED,
        adminId,
        isAvailableForSupport: isAvailable,
      }),
    );
  });

  it('does not publish or write an unchanged value', async () => {
    await useCase.execute(adminId, { isAvailable: false });
    expect(save).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it('does not publish twice when another write already set the same value', async () => {
    findById.mockResolvedValueOnce(admin(false)).mockResolvedValueOnce(admin(true));
    save.mockResolvedValueOnce(null);
    await expect(useCase.execute(adminId, { isAvailable: true })).resolves.toMatchObject({
      isAvailableForSupport: true,
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(publish).not.toHaveBeenCalled();
  });

  it('does not publish when MongoDB rejects the write', async () => {
    const error = new Error('Write failed');
    save.mockRejectedValueOnce(error);
    await expect(useCase.execute(adminId, { isAvailable: true })).rejects.toBe(error);
    expect(publish).not.toHaveBeenCalled();
  });

  it('returns the saved availability even if publishing fails', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    publish.mockRejectedValueOnce(new Error('Listener failed'));
    await expect(useCase.execute(adminId, { isAvailable: true })).resolves.toMatchObject({
      isAvailableForSupport: true,
    });
  });

  it('does not restore a stale RBAC snapshot when permissions are invalidated after save', async () => {
    const rbacCache = new Map<string, AdminLiveRbacSnapshot>([
      [
        adminId,
        {
          status: AdminStatus.ACTIVE,
          role: AdminRole.ADMIN,
          permissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE],
        },
      ],
    ]);
    const cloneAdmin = (source: AdminAggregate): AdminAggregate =>
      admin(source.isAvailableForSupport, [...source.permissions], source.role);
    let stored = admin(false, [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE], AdminRole.ADMIN);
    const setRbacSnapshot = jest.fn((id: string, snapshot: AdminLiveRbacSnapshot) => {
      rbacCache.set(id, snapshot);
      return Promise.resolve();
    });
    const invalidateRbacSnapshot = jest.fn((id: string) => {
      rbacCache.delete(id);
      return Promise.resolve();
    });
    const update = jest.fn((changed: AdminAggregate) => {
      stored = cloneAdmin(changed);
      return Promise.resolve(cloneAdmin(stored));
    });

    const permissionModule = await Test.createTestingModule({
      providers: [
        UpdateAdminUseCase,
        {
          provide: ADMIN_REPOSITORY,
          useValue: {
            findById: jest.fn(() => Promise.resolve(cloneAdmin(stored))),
            update,
          },
        },
        {
          provide: ADMIN_SESSION_SERVICE,
          useValue: { setRbacSnapshot, invalidateRbacSnapshot },
        },
        {
          provide: DOMAIN_EVENT_PUBLISHER,
          useValue: { publish: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    let signalPublishStarted!: () => void;
    const publishStarted = new Promise<void>((resolve) => {
      signalPublishStarted = resolve;
    });
    let releaseToggle!: () => void;
    const toggleResumed = new Promise<void>((resolve) => {
      releaseToggle = resolve;
    });

    try {
      findById.mockImplementation(() => Promise.resolve(cloneAdmin(stored)));
      save.mockImplementationOnce((changed) => {
        stored = cloneAdmin(changed);
        return Promise.resolve(cloneAdmin(stored));
      });
      publish.mockImplementationOnce(async () => {
        signalPublishStarted();
        await toggleResumed;
      });

      const togglePromise = useCase.execute(adminId, { isAvailable: true });
      await Promise.race([publishStarted, togglePromise]);

      await permissionModule.get(UpdateAdminUseCase).execute(adminId, { permissions: [] });
      expect(invalidateRbacSnapshot).toHaveBeenCalledWith(adminId);
      expect(rbacCache.has(adminId)).toBe(false);

      releaseToggle();
      await expect(togglePromise).resolves.toMatchObject({ isAvailableForSupport: true });

      expect(setRbacSnapshot).not.toHaveBeenCalled();
      expect(rbacCache.has(adminId)).toBe(false);
      expect(publish).toHaveBeenCalledTimes(1);
    } finally {
      releaseToggle();
      await permissionModule.close();
    }
  });
});
