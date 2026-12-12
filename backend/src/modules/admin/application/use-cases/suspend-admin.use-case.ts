import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import { AdminSupportEligibilityChangeReason } from '../../../../shared/domain/events/admin-support-events.contract';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { AdminSuspensionUnit } from '../../domain/enums/admin.enums';
import { AdminSupportEligibilityChangedDomainEvent } from '../../domain/events/admin-support-eligibility-changed.domain-event';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { AdminSuspensionDurationVO } from '../../domain/value-objects/admin-suspension-duration.vo';
import { SuspendAdminDto } from '../dtos/admin-status.dto';
import { ISuspendAdminUseCase } from '../interfaces/admin-status.use-case.interface';

@Injectable()
export class SuspendAdminUseCase implements ISuspendAdminUseCase {
  private readonly _logger = new Logger(SuspendAdminUseCase.name);

  constructor(
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService,
    @Inject(DOMAIN_EVENT_PUBLISHER)
    private readonly _events: IDomainEventPublisher,
  ) {}

  async execute(targetAdminId: string, dto: SuspendAdminDto, actionByAdminId: string): Promise<void> {
    const admin = await this._adminRepository.findById(targetAdminId);
    if (!admin) throw new DomainException(ErrorCode.USER_NOT_FOUND, ADMIN_ERROR_MESSAGES.ADMIN_NOT_FOUND);

    const durationVO = new AdminSuspensionDurationVO(dto.duration, dto.unit as AdminSuspensionUnit);

    admin.suspendAccount(durationVO, dto.reason, actionByAdminId);
    await this._adminRepository.update(admin);

    await Promise.all([
      this._sessionService.revokeAllSessions(targetAdminId),
      this._sessionService.invalidateRbacSnapshot(targetAdminId),
    ]);

    try {
      await this._events.publish(
        new AdminSupportEligibilityChangedDomainEvent(targetAdminId, AdminSupportEligibilityChangeReason.SUSPENDED),
      );
    } catch {
      this._logger.warn(ADMIN_ERROR_MESSAGES.SUPPORT_ELIGIBILITY_PUBLISH_FAILED(targetAdminId));
    }
  }
}
