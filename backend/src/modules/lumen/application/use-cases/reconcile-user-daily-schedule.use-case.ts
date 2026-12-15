import { Inject, Injectable } from '@nestjs/common';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';
import {
  BILLING_SUBSCRIPTION_FACADE,
  IBillingSubscriptionFacade,
} from '../../../billing/application/interfaces/billing-facades.interface';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { IUserLumenFacade, USER_LUMEN_FACADE } from '../../../users/application/interfaces/user-lumen-facade.interface';
import { LUMEN_POLICY } from '../../domain/constants/lumen.constants';
import { LumenActivityLog } from '../../domain/entities/lumen-activity-log.entity';
import { LumenActivityEventType } from '../../domain/enums/lumen.enums';
import {
  ILumenActivityLogRepository,
  LUMEN_ACTIVITY_LOG_REPOSITORY,
} from '../../domain/interfaces/lumen-activity-log-repository.interface';
import { LumenSchedulePolicy } from '../../domain/policies/lumen-schedule.policy';
import { LUMEN_APPLICATION_CONSTANTS } from '../constants/lumen-application.constants';
import { IReconcileUserDailyScheduleUseCase } from '../interfaces/lumen-scheduler.use-cases.interface';

@Injectable()
export class ReconcileUserDailyScheduleUseCase implements IReconcileUserDailyScheduleUseCase {
  constructor(
    @Inject(USER_LUMEN_FACADE) private readonly _userLumenFacade: IUserLumenFacade,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _systemSettingsFacade: ISystemSettingsFacade,
    @Inject(BILLING_SUBSCRIPTION_FACADE) private readonly _billingFacade: IBillingSubscriptionFacade,
    @Inject(LUMEN_ACTIVITY_LOG_REPOSITORY) private readonly _activityLogRepository: ILumenActivityLogRepository,
  ) {}

  async execute(userId: string, now: Date = new Date()): Promise<void> {
    const aiPolicy = await this._systemSettingsFacade.getAiFeaturesPolicy();
    if (!aiPolicy.lumenEnabled) {
      return;
    }

    const schedule = await this._userLumenFacade.getUserLumenSchedule(userId);
    if (
      !schedule ||
      !schedule.isAccountActive ||
      !schedule.isKycApproved ||
      !schedule.castingDirectorCompleted ||
      !schedule.lumenEnabled
    ) {
      return;
    }

    const dormantCutoff = new Date(
      now.getTime() - LUMEN_POLICY.DORMANT_USER_MAX_INACTIVE_DAYS * LUMEN_APPLICATION_CONSTANTS.MS_PER_DAY,
    );
    if (!schedule.lastLogin || schedule.lastLogin < dormantCutoff) {
      return;
    }

    const hasHighQuota = await this._billingFacade.hasEntitlement(userId, SubscriptionEntitlement.LUMEN_HIGH_QUOTA);
    const targetQuota = hasHighQuota ? aiPolicy.lumenPremiumDailyQuota : aiPolicy.lumenFreeDailyQuota;

    const reconciled = LumenSchedulePolicy.reconcileDailySchedule({
      timezone: schedule.timezone,
      targetQuota,
      generatedToday: schedule.lumenRecommendationGeneratedToday,
      existingDailyMatchHours: schedule.dailyMatchHours,
      lastLumenResetLocalDate: schedule.lastLumenResetLocalDate,
      now,
    });

    await this._userLumenFacade.updateDailySchedule({
      userId,
      dailyMatchHours: reconciled.dailyMatchHours,
      resetLocalDate: reconciled.localDate,
      resetDailyCounter: reconciled.resetDailyCounter,
    });

    await this._activityLogRepository.create(
      new LumenActivityLog({
        userId,
        candidateId: null,
        eventType: LumenActivityEventType.SCHEDULE_RECONCILED,
        metadata: {
          localDate: reconciled.localDate,
          slotCount: reconciled.dailyMatchHours.length,
          targetQuota,
          resetDailyCounter: reconciled.resetDailyCounter,
        },
      }),
    );
  }
}
