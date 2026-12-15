import { Inject, Injectable } from '@nestjs/common';
import { IUserLumenFacade, USER_LUMEN_FACADE } from '../../../users/application/interfaces/user-lumen-facade.interface';
import { LUMEN_POLICY, LUMEN_TIME_CONSTANTS } from '../../domain/constants/lumen.constants';
import { LumenSchedulePolicy } from '../../domain/policies/lumen-schedule.policy';
import {
  IReconcileUserDailyScheduleUseCase,
  IRunLumenHourlyPlannerUseCase,
  RECONCILE_USER_DAILY_SCHEDULE_USE_CASE,
} from '../interfaces/lumen-scheduler.use-cases.interface';

@Injectable()
export class RunLumenHourlyPlannerUseCase implements IRunLumenHourlyPlannerUseCase {
  constructor(
    @Inject(USER_LUMEN_FACADE) private readonly _userLumenFacade: IUserLumenFacade,
    @Inject(RECONCILE_USER_DAILY_SCHEDULE_USE_CASE)
    private readonly _reconcileScheduleUseCase: IReconcileUserDailyScheduleUseCase,
  ) {}

  async execute(now: Date = new Date()): Promise<number> {
    const activeSince = new Date(
      now.getTime() - LUMEN_POLICY.DORMANT_USER_MAX_INACTIVE_DAYS * LUMEN_TIME_CONSTANTS.MS_PER_DAY,
    );
    const eligibleUsers = await this._userLumenFacade.findEligibleLumenUsers(activeSince);

    let reconciledCount = 0;
    for (const user of eligibleUsers) {
      const { localDate } = LumenSchedulePolicy.getLocalClockParts(now, user.timezone);
      if (localDate !== user.lastLumenResetLocalDate) {
        await this._reconcileScheduleUseCase.execute(user.userId, now);
        reconciledCount += 1;
      }
    }

    return reconciledCount;
  }
}
