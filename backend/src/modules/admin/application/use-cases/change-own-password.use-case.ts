import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { IPasswordHasher, PASSWORD_HASHER } from '../../../../shared/domain/interfaces/password-hasher.interface';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { ChangeAdminPasswordDto } from '../dtos/admin-account.dto';
import { IChangeOwnPasswordUseCase } from '../interfaces/admin-account.use-cases.interface';

@Injectable()
export class ChangeOwnPasswordUseCase implements IChangeOwnPasswordUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY) private readonly _adminRepository: IAdminRepository,
    @Inject(PASSWORD_HASHER) private readonly _passwordHasher: IPasswordHasher,
    @Inject(ADMIN_SESSION_SERVICE) private readonly _sessionService: IAdminSessionService,
  ) {}

  async execute(adminId: string, currentSessionId: string | undefined, dto: ChangeAdminPasswordDto): Promise<void> {
    const admin = await this._adminRepository.findById(adminId);
    if (!admin) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, ADMIN_ERROR_MESSAGES.ADMIN_NOT_FOUND);
    }

    if (!admin.passwordHash) {
      throw new DomainException(ErrorCode.INVALID_CREDENTIALS, ADMIN_ERROR_MESSAGES.ADMIN_PASSWORD_NOT_SET);
    }

    const isCurrentValid = await this._passwordHasher.compare(dto.currentPassword, admin.passwordHash);
    if (!isCurrentValid) {
      throw new DomainException(ErrorCode.INVALID_CREDENTIALS, ADMIN_ERROR_MESSAGES.CURRENT_PASSWORD_INCORRECT);
    }

    const isSamePassword = await this._passwordHasher.compare(dto.newPassword, admin.passwordHash);
    if (isSamePassword) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_ERROR_MESSAGES.NEW_PASSWORD_SAME_AS_CURRENT);
    }

    const newPasswordHash = await this._passwordHasher.hash(dto.newPassword);
    admin.updatePassword(newPasswordHash);
    await this._adminRepository.update(admin);

    if (dto.revokeOtherSessions !== false && currentSessionId) {
      await this._sessionService.revokeAllOtherSessions(adminId, currentSessionId);
    }
  }
}
