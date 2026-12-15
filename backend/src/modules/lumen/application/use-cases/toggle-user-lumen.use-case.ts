import { Inject, Injectable } from '@nestjs/common';
import { IUserLumenFacade, USER_LUMEN_FACADE } from '../../../users/application/interfaces/user-lumen-facade.interface';
import { ToggleUserLumenDto } from '../dtos/lumen-user-requests.dto';
import { ToggleUserLumenResponseDto } from '../dtos/lumen-user-responses.dto';
import {
  IReconcileUserDailyScheduleUseCase,
  RECONCILE_USER_DAILY_SCHEDULE_USE_CASE,
} from '../interfaces/lumen-scheduler.use-cases.interface';
import { IToggleUserLumenUseCase } from '../interfaces/lumen-user.use-cases.interface';

@Injectable()
export class ToggleUserLumenUseCase implements IToggleUserLumenUseCase {
  constructor(
    @Inject(USER_LUMEN_FACADE) private readonly _userLumenFacade: IUserLumenFacade,
    @Inject(RECONCILE_USER_DAILY_SCHEDULE_USE_CASE)
    private readonly _reconcileScheduleUseCase: IReconcileUserDailyScheduleUseCase,
  ) {}

  async execute(userId: string, dto: ToggleUserLumenDto): Promise<ToggleUserLumenResponseDto> {
    await this._userLumenFacade.setLumenEnabled(userId, dto.enabled);

    if (!dto.enabled) {
      return {
        lumenEnabled: false,
        dailyMatchHours: [],
      };
    }

    await this._reconcileScheduleUseCase.execute(userId);
    const refreshed = await this._userLumenFacade.getUserLumenSchedule(userId);

    return {
      lumenEnabled: true,
      dailyMatchHours: refreshed?.dailyMatchHours ?? [],
    };
  }
}
