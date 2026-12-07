import { Inject, Injectable } from '@nestjs/common';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { AdminAccountProfileDto, ToggleSupportAvailabilityDto } from '../dtos/admin-account.dto';
import { IToggleSupportAvailabilityUseCase } from '../interfaces/admin-account.use-cases.interface';
import { BaseAdminAccountProfileUseCase } from './base-admin-account-profile.use-case';

@Injectable()
export class ToggleSupportAvailabilityUseCase
  extends BaseAdminAccountProfileUseCase
  implements IToggleSupportAvailabilityUseCase
{
  constructor(
    @Inject(ADMIN_REPOSITORY) adminRepository: IAdminRepository,
    @Inject(PRIVATE_S3_STORAGE_SERVICE) privateS3StorageService: IPrivateS3StorageService,
    @Inject(ADMIN_SESSION_SERVICE) private readonly _sessionService: IAdminSessionService,
  ) {
    super(adminRepository, privateS3StorageService);
  }

  async execute(adminId: string, dto: ToggleSupportAvailabilityDto): Promise<AdminAccountProfileDto> {
    const admin = await this._findAdminOrFail(adminId);
    admin.setSupportAvailability(dto.isAvailable);
    await this._adminRepository.update(admin);

    await this._sessionService.setRbacSnapshot(
      adminId,
      {
        status: admin.status,
        role: admin.role,
        permissions: [...admin.permissions],
      },
      ADMIN_POLICY.RBAC_CACHE_TTL_SECONDS,
    );

    return this._toProfileDto(admin);
  }
}
