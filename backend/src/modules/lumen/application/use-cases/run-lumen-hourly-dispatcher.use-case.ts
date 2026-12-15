import { Inject, Injectable } from '@nestjs/common';
import { IUserLumenFacade, USER_LUMEN_FACADE } from '../../../users/application/interfaces/user-lumen-facade.interface';
import { LUMEN_APPLICATION_CONSTANTS } from '../../domain/constants/lumen.constants';
import { LumenSchedulePolicy } from '../../domain/policies/lumen-schedule.policy';
import { ILumenQueueBridge, LUMEN_QUEUE_BRIDGE } from '../interfaces/lumen-queue-bridge.interface';
import { IRunLumenHourlyDispatcherUseCase } from '../interfaces/lumen-scheduler.use-cases.interface';

@Injectable()
export class RunLumenHourlyDispatcherUseCase implements IRunLumenHourlyDispatcherUseCase {
  constructor(
    @Inject(USER_LUMEN_FACADE) private readonly _userLumenFacade: IUserLumenFacade,
    @Inject(LUMEN_QUEUE_BRIDGE) private readonly _queueBridge: ILumenQueueBridge,
  ) {}

  async execute(now: Date = new Date()): Promise<number> {
    const activeSince = LumenSchedulePolicy.getDormantCutoff(now);
    const currentUtcHour = now.getUTCHours();
    const utcDateKey = now.toISOString().slice(0, LUMEN_APPLICATION_CONSTANTS.UTC_DATE_SLICE_END_INDEX);
    const userIds = await this._userLumenFacade.findUsersScheduledForUtcHour(currentUtcHour, activeSince);

    if (userIds.length === 0) {
      return 0;
    }

    await this._queueBridge.enqueueGenerateRecommendationsBulk(
      userIds.map((userId) => ({ userId, utcHour: currentUtcHour, utcDateKey })),
    );

    return userIds.length;
  }
}
