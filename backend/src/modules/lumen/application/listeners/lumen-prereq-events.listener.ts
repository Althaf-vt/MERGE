import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';
import {
  CastingDirectorCompletedDomainEvent,
  LUMEN_PREREQ_EVENTS,
  SubscriptionActivatedDomainEvent,
} from '../../../../shared/domain/events/lumen-prereq-events.contract';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  IReconcileUserDailyScheduleUseCase,
  RECONCILE_USER_DAILY_SCHEDULE_USE_CASE,
} from '../interfaces/lumen-scheduler.use-cases.interface';

@Injectable()
export class LumenPrereqEventsListener {
  private readonly _logger = new Logger(LumenPrereqEventsListener.name);

  constructor(
    @Inject(RECONCILE_USER_DAILY_SCHEDULE_USE_CASE)
    private readonly _reconcileScheduleUseCase: IReconcileUserDailyScheduleUseCase,
  ) {}

  @OnEvent(LUMEN_PREREQ_EVENTS.CASTING_DIRECTOR_COMPLETED)
  async handleCastingDirectorCompleted(event: CastingDirectorCompletedDomainEvent): Promise<void> {
    try {
      await this._reconcileScheduleUseCase.execute(event.userId);
    } catch (error: unknown) {
      this._logger.error(
        `Failed to reconcile Lumen schedule on casting completion for user ${event.userId}: ${getErrorMessage(error)}`,
      );
    }
  }

  @OnEvent(LUMEN_PREREQ_EVENTS.SUBSCRIPTION_ACTIVATED)
  async handleSubscriptionActivated(event: SubscriptionActivatedDomainEvent): Promise<void> {
    if (!event.entitlements.includes(SubscriptionEntitlement.LUMEN_HIGH_QUOTA)) {
      return;
    }

    try {
      await this._reconcileScheduleUseCase.execute(event.userId);
    } catch (error: unknown) {
      this._logger.error(
        `Failed to reconcile Lumen schedule on subscription activation for user ${event.userId}: ${getErrorMessage(error)}`,
      );
    }
  }
}
