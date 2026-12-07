import { Inject, Injectable } from '@nestjs/common';
import { ISuspendAdminUseCase } from '../interfaces/admin-status.use-case.interface';
import {
  ADMIN_REPOSITORY,
  IAdminRepository,
} from '../../domain/interfaces/admin-repository.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { SuspendAdminDto } from '../dtos/admin-status.dto';
import { AdminSuspensionDurationVO } from '../../domain/value-objects/admin-suspension-duration.vo';
import { AdminSuspensionUnit } from '../../domain/enums/admin.enums';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import {
  ADMIN_SESSION_SERVICE,
  IAdminSessionService,
} from '../../domain/interfaces/admin-session.interface';

@Injectable()
export class SuspendAdminUseCase implements ISuspendAdminUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService,
  ) {}

  async execute(
    targetAdminId: string,
    dto: SuspendAdminDto,
    actionByAdminId: string,
  ): Promise<void> {
    const admin = await this._adminRepository.findById(targetAdminId);
    if (!admin)
      throw new DomainException(
        ErrorCode.USER_NOT_FOUND,
        ADMIN_ERROR_MESSAGES.ADMIN_NOT_FOUND,
      );

    const durationVO = new AdminSuspensionDurationVO(
      dto.duration,
      dto.unit as AdminSuspensionUnit,
    );

    admin.suspendAccount(durationVO, dto.reason, actionByAdminId);
    await this._adminRepository.update(admin);

    await Promise.all([
      this._sessionService.revokeAllSessions(targetAdminId),
      this._sessionService.invalidateRbacSnapshot(targetAdminId),
    ]);
  }
}
