import { Inject, Injectable } from '@nestjs/common';
import {
  IUserLumenFacade,
  UpdateUserLumenScheduleInput,
  UserLumenScheduleDto,
} from '../interfaces/user-lumen-facade.interface';
import {
  CLAIM_USER_LUMEN_MATCH_SLOT_USE_CASE,
  FIND_ELIGIBLE_LUMEN_USERS_USE_CASE,
  FIND_USERS_SCHEDULED_FOR_LUMEN_HOUR_USE_CASE,
  GET_USER_LUMEN_SCHEDULE_USE_CASE,
  IClaimUserLumenMatchSlotUseCase,
  IFindEligibleLumenUsersUseCase,
  IFindUsersScheduledForLumenHourUseCase,
  IGetUserLumenScheduleUseCase,
  IIncrementUserLumenGeneratedTodayUseCase,
  INCREMENT_USER_LUMEN_GENERATED_TODAY_USE_CASE,
  ISetUserLumenEnabledUseCase,
  IUpdateUserLumenScheduleUseCase,
  SET_USER_LUMEN_ENABLED_USE_CASE,
  UPDATE_USER_LUMEN_SCHEDULE_USE_CASE,
} from '../interfaces/user-lumen.use-cases.interface';

@Injectable()
export class UserLumenFacade implements IUserLumenFacade {
  constructor(
    @Inject(GET_USER_LUMEN_SCHEDULE_USE_CASE)
    private readonly _getUserLumenScheduleUseCase: IGetUserLumenScheduleUseCase,
    @Inject(FIND_ELIGIBLE_LUMEN_USERS_USE_CASE)
    private readonly _findEligibleLumenUsersUseCase: IFindEligibleLumenUsersUseCase,
    @Inject(FIND_USERS_SCHEDULED_FOR_LUMEN_HOUR_USE_CASE)
    private readonly _findUsersScheduledForLumenHourUseCase: IFindUsersScheduledForLumenHourUseCase,
    @Inject(UPDATE_USER_LUMEN_SCHEDULE_USE_CASE)
    private readonly _updateUserLumenScheduleUseCase: IUpdateUserLumenScheduleUseCase,
    @Inject(CLAIM_USER_LUMEN_MATCH_SLOT_USE_CASE)
    private readonly _claimUserLumenMatchSlotUseCase: IClaimUserLumenMatchSlotUseCase,
    @Inject(INCREMENT_USER_LUMEN_GENERATED_TODAY_USE_CASE)
    private readonly _incrementUserLumenGeneratedTodayUseCase: IIncrementUserLumenGeneratedTodayUseCase,
    @Inject(SET_USER_LUMEN_ENABLED_USE_CASE)
    private readonly _setUserLumenEnabledUseCase: ISetUserLumenEnabledUseCase,
  ) {}

  async getUserLumenSchedule(userId: string): Promise<UserLumenScheduleDto | null> {
    return this._getUserLumenScheduleUseCase.execute(userId);
  }

  async findEligibleLumenUsers(activeSince: Date): Promise<UserLumenScheduleDto[]> {
    return this._findEligibleLumenUsersUseCase.execute(activeSince);
  }

  async findUsersScheduledForUtcHour(utcHour: number, activeSince: Date): Promise<string[]> {
    return this._findUsersScheduledForLumenHourUseCase.execute(utcHour, activeSince);
  }

  async updateDailySchedule(input: UpdateUserLumenScheduleInput): Promise<void> {
    return this._updateUserLumenScheduleUseCase.execute(input);
  }

  async claimLumenMatchSlot(userId: string, utcHour: number, maxDailyQuota: number): Promise<boolean> {
    return this._claimUserLumenMatchSlotUseCase.execute(userId, utcHour, maxDailyQuota);
  }

  async incrementLumenGeneratedToday(userId: string, maxDailyQuota: number): Promise<boolean> {
    return this._incrementUserLumenGeneratedTodayUseCase.execute(userId, maxDailyQuota);
  }

  async setLumenEnabled(userId: string, enabled: boolean): Promise<UserLumenScheduleDto> {
    return this._setUserLumenEnabledUseCase.execute(userId, enabled);
  }
}
