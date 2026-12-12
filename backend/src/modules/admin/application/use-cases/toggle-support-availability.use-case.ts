import { Inject, Injectable, Logger } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { AdminSupportAvailabilityChangedDomainEvent } from '../../domain/events/admin-support-availability-changed.domain-event';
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
  private readonly _availabilityLogger = new Logger(ToggleSupportAvailabilityUseCase.name);

  constructor(
    @Inject(ADMIN_REPOSITORY) adminRepository: IAdminRepository,
    @Inject(PRIVATE_S3_STORAGE_SERVICE) privateS3StorageService: IPrivateS3StorageService,
    @Inject(ADMIN_SESSION_SERVICE) private readonly _sessionService: IAdminSessionService,
    @Inject(DOMAIN_EVENT_PUBLISHER) private readonly _events: IDomainEventPublisher,
  ) {
    super(adminRepository, privateS3StorageService);
  }

  async execute(adminId: string, dto: ToggleSupportAvailabilityDto): Promise<AdminAccountProfileDto> {
    for (let attempt = 0; attempt < ADMIN_POLICY.SUPPORT_AVAILABILITY_WRITE_ATTEMPTS; attempt += 1) {
      const admin = await this._findAdminOrFail(adminId);
      const wasAvailable = admin.isAvailableForSupport;
      admin.setSupportAvailability(dto.isAvailable);
      if (wasAvailable === admin.isAvailableForSupport) return this._toProfileDto(admin);

      const saved = await this._adminRepository.saveSupportAvailabilityChange(admin);
      if (!saved) continue;

      try {
        await this._events.publish(
          new AdminSupportAvailabilityChangedDomainEvent(saved.id ?? adminId, saved.isAvailableForSupport),
        );
      } catch {
        this._availabilityLogger.warn(ADMIN_ERROR_MESSAGES.SUPPORT_AVAILABILITY_PUBLISH_FAILED(adminId));
      }

      await this._sessionService.setRbacSnapshot(
        adminId,
        { status: saved.status, role: saved.role, permissions: [...saved.permissions] },
        ADMIN_POLICY.RBAC_CACHE_TTL_SECONDS,
      );
      return this._toProfileDto(saved);
    }

    throw new DomainException(ErrorCode.CONFLICT, ADMIN_ERROR_MESSAGES.SUPPORT_AVAILABILITY_WRITE_CONFLICT);
  }
}
