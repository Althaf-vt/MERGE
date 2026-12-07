import { Inject, Injectable } from '@nestjs/common';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { AdminAccountProfileDto } from '../dtos/admin-account.dto';
import { IGetOwnAccountUseCase } from '../interfaces/admin-account.use-cases.interface';
import { BaseAdminAccountProfileUseCase } from './base-admin-account-profile.use-case';

@Injectable()
export class GetOwnAccountUseCase extends BaseAdminAccountProfileUseCase implements IGetOwnAccountUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY) adminRepository: IAdminRepository,
    @Inject(PRIVATE_S3_STORAGE_SERVICE) privateS3StorageService: IPrivateS3StorageService,
  ) {
    super(adminRepository, privateS3StorageService);
  }

  async execute(adminId: string): Promise<AdminAccountProfileDto> {
    const admin = await this._findAdminOrFail(adminId);
    return this._toProfileDto(admin);
  }
}
