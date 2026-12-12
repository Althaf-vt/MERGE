import { Inject, Injectable, Logger } from '@nestjs/common';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import { AdminSupportEligibilityChangeReason } from '../../../../shared/domain/events/admin-support-events.contract';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { AdminSupportEligibilityChangedDomainEvent } from '../../domain/events/admin-support-eligibility-changed.domain-event';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { UpdateAdminDto } from '../dtos/admin-management.dto';
import { IUpdateAdminUseCase } from '../interfaces/admin-management.use-case.interface';

@Injectable()
export class UpdateAdminUseCase implements IUpdateAdminUseCase {
  private readonly _logger = new Logger(UpdateAdminUseCase.name);

  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService,
    @Inject(DOMAIN_EVENT_PUBLISHER)
    private readonly _events: IDomainEventPublisher,
  ) {}

  async execute(targetAdminId: string, dto: UpdateAdminDto): Promise<void> {
    const admin = await this._adminRepository.findById(targetAdminId);

    if (!admin) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, ADMIN_ERROR_MESSAGES.ADMIN_NOT_FOUND);
    }

    if (dto.permissions) {
      admin.assignPermissions(dto.permissions as AdminPermission[]);
    }

    if (dto.role) {
      admin.changeRole(dto.role as AdminRole);
    }

    await this._adminRepository.update(admin);
    await this._sessionService.invalidateRbacSnapshot(targetAdminId);

    if (dto.permissions || dto.role) {
      try {
        await this._events.publish(
          new AdminSupportEligibilityChangedDomainEvent(
            targetAdminId,
            AdminSupportEligibilityChangeReason.PERMISSIONS_OR_ROLE_UPDATED,
          ),
        );
      } catch {
        this._logger.warn(ADMIN_ERROR_MESSAGES.SUPPORT_ELIGIBILITY_PUBLISH_FAILED(targetAdminId));
      }
    }
  }
}
