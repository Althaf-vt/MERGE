import { Inject, Injectable } from '@nestjs/common';
import { ALLOWED_IMAGE_MIME_TYPES } from '../../../../shared/domain/constants/file-validation.constant';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { AdminAccountProfileDto } from '../dtos/admin-account.dto';
import { IUploadAdminPhotoUseCase } from '../interfaces/admin-account.use-cases.interface';
import { BaseAdminAccountProfileUseCase } from './base-admin-account-profile.use-case';

@Injectable()
export class UploadAdminPhotoUseCase extends BaseAdminAccountProfileUseCase implements IUploadAdminPhotoUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY) adminRepository: IAdminRepository,
    @Inject(PRIVATE_S3_STORAGE_SERVICE) privateS3StorageService: IPrivateS3StorageService,
  ) {
    super(adminRepository, privateS3StorageService);
  }

  async execute(adminId: string, fileBuffer: Buffer): Promise<AdminAccountProfileDto> {
    const admin = await this._findAdminOrFail(adminId);
    const previousPhotoKey = admin.profilePhotoUrl;

    const uploadResult = await this._privateS3StorageService.uploadPrivateFile({
      folder: `${ADMIN_POLICY.AVATAR_FOLDER_PREFIX}/${adminId}`,
      buffer: fileBuffer,
      allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
      maxSizeBytes: ADMIN_POLICY.AVATAR_MAX_BYTES,
    });

    admin.updateProfilePhoto(uploadResult.key);
    await this._adminRepository.update(admin);
    await this._deleteOldPhotoSafely(previousPhotoKey);
    return this._toProfileDto(admin);
  }
}
