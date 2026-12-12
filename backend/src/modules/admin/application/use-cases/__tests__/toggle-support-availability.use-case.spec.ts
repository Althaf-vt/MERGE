import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AdminRole } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_AVAILABILITY_CHANGED } from '../../../../../shared/domain/events/admin-support-events.contract';
import { DOMAIN_EVENT_PUBLISHER } from '../../../../../shared/domain/events/domain-event-publisher.interface';
import { PRIVATE_S3_STORAGE_SERVICE } from '../../../../../shared/domain/interfaces/private-s3-storage.interface';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { AdminAggregate } from '../../../domain/entities/admin.entity';
import { AdminStatus } from '../../../domain/enums/admin.enums';
import { ADMIN_REPOSITORY } from '../../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE } from '../../../domain/interfaces/admin-session.interface';
import { ToggleSupportAvailabilityUseCase } from '../toggle-support-availability.use-case';

describe('ToggleSupportAvailabilityUseCase', () => {
  const adminId = '507f1f77bcf86cd799439011';
  const findById = jest.fn<Promise<AdminAggregate | null>, [string]>();
  const save = jest.fn<Promise<AdminAggregate | null>, [AdminAggregate]>();
  const publish = jest.fn().mockResolvedValue(undefined);
  const setRbacSnapshot = jest.fn().mockResolvedValue(undefined);
  let module: TestingModule;
  let useCase: ToggleSupportAvailabilityUseCase;

  function admin(isAvailableForSupport: boolean): AdminAggregate {
    return new AdminAggregate({
      id: adminId,
      email: new EmailVO('admin@example.com'),
      role: AdminRole.SUPER_ADMIN,
      status: AdminStatus.ACTIVE,
      permissions: [],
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
        { provide: ADMIN_SESSION_SERVICE, useValue: { setRbacSnapshot } },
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
    expect(setRbacSnapshot).toHaveBeenCalledTimes(1);
  });
});
