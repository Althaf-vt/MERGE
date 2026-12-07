import { Inject, Injectable } from '@nestjs/common';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { AdminAccountProfileDto } from '../dtos/admin-account.dto';
import { IRemoveAdminPhotoUseCase } from '../interfaces/admin-account.use-cases.interface';
import { BaseAdminAccountProfileUseCase } from './base-admin-account-profile.use-case';

@Injectable()
export class RemoveAdminPhotoUseCase extends BaseAdminAccountProfileUseCase implements IRemoveAdminPhotoUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY) adminRepository: IAdminRepository,
    @Inject(PRIVATE_S3_STORAGE_SERVICE) privateS3StorageService: IPrivateS3StorageService,
  ) {
    super(adminRepository, privateS3StorageService);
  }

  async execute(adminId: string): Promise<AdminAccountProfileDto> {
    const admin = await this._findAdminOrFail(adminId);
    const previousPhotoKey = admin.profilePhotoUrl;

    admin.updateProfilePhoto(null);
    await this._adminRepository.update(admin);
    await this._deleteOldPhotoSafely(previousPhotoKey);
    return this._toProfileDto(admin);
  }
}
