import { Inject, Injectable, Logger } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import {
  ADMIN_REPOSITORY,
  IActiveAdminReader,
  IAdminRepository,
} from '../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { FacadeAdminSummaryDto } from '../interfaces/admin-facade.interface';
import {
  ICheckSupportAdminAuthorizationUseCase,
  IGetAdminSummariesByIdsUseCase,
  IGetAssignableSupportAdminsUseCase,
  IGetEligibleSupportAdminsUseCase,
  IInvalidateAdminAuthCacheUseCase,
  IRevokeAllAdminSessionsUseCase,
} from '../interfaces/admin-facade-use-cases.interface';
import { FacadeSupportAdminDto, SupportAdminAuthorizationQuery } from '../interfaces/admin-support-facade.interface';
import { AdminFacadeMapper } from '../mappers/admin-facade.mapper';

@Injectable()
export class GetEligibleSupportAdminsUseCase implements IGetEligibleSupportAdminsUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: Pick<IAdminRepository, 'findAvailableSupportAdmins'>,
  ) {}

  async execute(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]> {
    const availableAdmins = await this._adminRepository.findAvailableSupportAdmins();

    const eligibleAdmins = availableAdmins.filter((admin) =>
      requiredPermissions.every((permission) => admin.hasPermission(permission)),
    );

    return AdminFacadeMapper.toSupportAdminDtoList(eligibleAdmins);
  }
}

@Injectable()
export class GetAssignableSupportAdminsUseCase implements IGetAssignableSupportAdminsUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IActiveAdminReader,
  ) {}

  async execute(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]> {
    const activeAdmins = await this._adminRepository.findActiveAdmins();
    const assignableAdmins = activeAdmins.filter((admin) =>
      requiredPermissions.every((permission) => admin.hasPermission(permission)),
    );

    return AdminFacadeMapper.toSupportAdminDtoList(assignableAdmins);
  }
}

@Injectable()
export class CheckSupportAdminAuthorizationUseCase implements ICheckSupportAdminAuthorizationUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: Pick<IAdminRepository, 'findByIds'>,
  ) {}

  async execute({
    adminId,
    requiredPermissions,
    requireAvailability,
  }: SupportAdminAuthorizationQuery): Promise<boolean> {
    const [admin] = await this._adminRepository.findByIds([adminId]);
    return admin?.isAuthorizedForSupport(requiredPermissions, requireAvailability) ?? false;
  }
}

@Injectable()
export class GetAdminSummariesByIdsUseCase implements IGetAdminSummariesByIdsUseCase {
  private readonly _logger = new Logger(GetAdminSummariesByIdsUseCase.name);

  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
    @Inject(PRIVATE_S3_STORAGE_SERVICE)
    private readonly _privateS3StorageService: IPrivateS3StorageService,
  ) {}

  async execute(adminIds: string[]): Promise<FacadeAdminSummaryDto[]> {
    const uniqueIds = Array.from(new Set(adminIds.filter((id) => Boolean(id))));
    if (uniqueIds.length === 0) {
      return [];
    }

    const admins = await this._adminRepository.findByIds(uniqueIds);
    const resolvedPhotoUrls = new Map<string, string>();

    await Promise.all(
      admins.map(async (admin) => {
        if (!admin.id || !admin.profilePhotoUrl) {
          return;
        }

        const resolvedUrl = await this._resolveProfilePhotoUrl(admin.profilePhotoUrl);
        if (resolvedUrl) {
          resolvedPhotoUrls.set(admin.id, resolvedUrl);
        }
      }),
    );

    return AdminFacadeMapper.toSummaryDtoList(admins, resolvedPhotoUrls);
  }

  private async _resolveProfilePhotoUrl(storedValue: string): Promise<string | null> {
    if (storedValue.startsWith('http://') || storedValue.startsWith('https://')) {
      return storedValue;
    }

    try {
      return await this._privateS3StorageService.getPresignedUrl(
        storedValue,
        ADMIN_POLICY.ADMIN_SUMMARY_PHOTO_EXPIRY_SECONDS,
      );
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Failed to presign admin profile photo key "${storedValue}": ${message}`);
      return null;
    }
  }
}

@Injectable()
export class InvalidateAdminAuthCacheUseCase implements IInvalidateAdminAuthCacheUseCase {
  constructor(
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService,
  ) {}

  async execute(adminId: string): Promise<void> {
    if (!adminId) {
      return;
    }

    await this._sessionService.invalidateRbacSnapshot(adminId);
  }
}

@Injectable()
export class RevokeAllAdminSessionsUseCase implements IRevokeAllAdminSessionsUseCase {
  constructor(
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService,
  ) {}

  async execute(adminId: string): Promise<void> {
    if (!adminId) {
      return;
    }

    await Promise.all([
      this._sessionService.revokeAllSessions(adminId),
      this._sessionService.invalidateRbacSnapshot(adminId),
    ]);
  }
}
