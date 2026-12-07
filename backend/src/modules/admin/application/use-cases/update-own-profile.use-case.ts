import { Inject, Injectable } from '@nestjs/common';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { AdminAccountProfileDto, UpdateAdminProfileDto } from '../dtos/admin-account.dto';
import { IUpdateOwnProfileUseCase } from '../interfaces/admin-account.use-cases.interface';
import { BaseAdminAccountProfileUseCase } from './base-admin-account-profile.use-case';

@Injectable()
export class UpdateOwnProfileUseCase extends BaseAdminAccountProfileUseCase implements IUpdateOwnProfileUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY) adminRepository: IAdminRepository,
    @Inject(PRIVATE_S3_STORAGE_SERVICE) privateS3StorageService: IPrivateS3StorageService,
  ) {
    super(adminRepository, privateS3StorageService);
  }

  async execute(adminId: string, dto: UpdateAdminProfileDto): Promise<AdminAccountProfileDto> {
    const admin = await this._findAdminOrFail(adminId);
    admin.updateOwnProfile(dto.fullName);
    await this._adminRepository.update(admin);
    return this._toProfileDto(admin);
  }
}
