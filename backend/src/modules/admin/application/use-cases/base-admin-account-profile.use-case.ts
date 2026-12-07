import { Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { IPrivateS3StorageService } from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { isHttpUrl } from '../../../../shared/domain/utils/url.util';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { AdminAggregate } from '../../domain/entities/admin.entity';
import { IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { AdminAccountProfileDto } from '../dtos/admin-account.dto';
import { AdminAccountDtoMapper } from '../mappers/admin-account-dto.mapper';

export abstract class BaseAdminAccountProfileUseCase {
  private readonly _logger = new Logger(BaseAdminAccountProfileUseCase.name);

  constructor(
    protected readonly _adminRepository: IAdminRepository,
    protected readonly _privateS3StorageService: IPrivateS3StorageService,
  ) {}

  protected async _findAdminOrFail(adminId: string): Promise<AdminAggregate> {
    const admin = await this._adminRepository.findById(adminId);
    if (!admin) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, ADMIN_ERROR_MESSAGES.ADMIN_NOT_FOUND);
    }

    return admin;
  }

  protected async _toProfileDto(admin: AdminAggregate): Promise<AdminAccountProfileDto> {
    const resolvedPhotoUrl = await this._resolveProfilePhotoUrl(admin.profilePhotoUrl);
    return AdminAccountDtoMapper.toProfileDto(admin, resolvedPhotoUrl);
  }

  protected async _deleteOldPhotoSafely(previousKey: string | null | undefined): Promise<void> {
    if (!previousKey || isHttpUrl(previousKey)) {
      return;
    }

    try {
      await this._privateS3StorageService.deletePrivateFile(previousKey);
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Failed to delete previous admin avatar key "${previousKey}": ${message}`);
    }
  }

  private async _resolveProfilePhotoUrl(storedValue: string | null | undefined): Promise<string | null> {
    if (!storedValue) {
      return null;
    }

    if (isHttpUrl(storedValue)) {
      return storedValue;
    }

    try {
      return await this._privateS3StorageService.getPresignedUrl(
        storedValue,
        ADMIN_POLICY.AVATAR_PRESIGNED_EXPIRY_SECONDS,
      );
    } catch (error: unknown) {
      const { message } = normalizeError(error);
      this._logger.warn(`Failed to presign admin avatar key "${storedValue}": ${message}`);
      return null;
    }
  }
}
