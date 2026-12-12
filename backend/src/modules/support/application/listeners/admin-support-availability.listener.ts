import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ADMIN_SUPPORT_AVAILABILITY_CHANGED,
  AdminSupportAvailabilityChangedEvent,
} from '../../../../shared/domain/events/admin-support-events.contract';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { SupportRoutingPoolPermissionsPolicy } from '../../domain/policies/support-routing-pool-permissions.policy';
import {
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  IEnqueueSupportRoutingPoolDrainJob,
} from '../interfaces/support-job-queue.interface';

@Injectable()
export class AdminSupportAvailabilityListener {
  private readonly _logger = new Logger(AdminSupportAvailabilityListener.name);

  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB) private readonly _drains: IEnqueueSupportRoutingPoolDrainJob,
  ) {}

  @OnEvent(ADMIN_SUPPORT_AVAILABILITY_CHANGED, { async: true, promisify: true, suppressErrors: false })
  public async scheduleEligiblePoolDrains({
    adminId,
    isAvailableForSupport,
  }: AdminSupportAvailabilityChangedEvent): Promise<void> {
    if (!isAvailableForSupport) return;

    for (const poolKey of Object.values(SupportRoutingPoolKey)) {
      try {
        if (
          await this._admins.isAdminAuthorizedForSupport({
            adminId,
            requiredPermissions: SupportRoutingPoolPermissionsPolicy.requiredForPool(poolKey),
            requireAvailability: true,
          })
        ) {
          await this._drains.enqueuePoolDrain(poolKey);
        }
      } catch {
        this._logger.warn(SUPPORT_ERROR_MESSAGES.AVAILABILITY_DRAIN_FAILED(adminId, poolKey));
      }
    }
  }
}
