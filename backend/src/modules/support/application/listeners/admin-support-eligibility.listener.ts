import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ADMIN_SUPPORT_ELIGIBILITY_CHANGED,
  AdminSupportEligibilityChangedEvent,
} from '../../../../shared/domain/events/admin-support-events.contract';
import {
  IRequeueIneligibleSupportAssignmentsUseCase,
  REQUEUE_INELIGIBLE_SUPPORT_ASSIGNMENTS_USE_CASE,
} from '../interfaces/requeue-ineligible-support-assignments.use-case.interface';

@Injectable()
export class AdminSupportEligibilityListener {
  constructor(
    @Inject(REQUEUE_INELIGIBLE_SUPPORT_ASSIGNMENTS_USE_CASE)
    private readonly _requeue: IRequeueIneligibleSupportAssignmentsUseCase,
  ) {}

  @OnEvent(ADMIN_SUPPORT_ELIGIBILITY_CHANGED, { async: true, promisify: true, suppressErrors: false })
  public async handleEligibilityChanged({ adminId }: AdminSupportEligibilityChangedEvent): Promise<void> {
    await this._requeue.execute(adminId);
  }
}
