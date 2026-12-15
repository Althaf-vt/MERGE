import { UpdateUserLumenScheduleInput, UserLumenScheduleDto } from './user-lumen-facade.interface';

export const GET_USER_LUMEN_SCHEDULE_USE_CASE = 'GET_USER_LUMEN_SCHEDULE_USE_CASE';
export interface IGetUserLumenScheduleUseCase {
  execute(userId: string): Promise<UserLumenScheduleDto | null>;
}

export const FIND_ELIGIBLE_LUMEN_USERS_USE_CASE = 'FIND_ELIGIBLE_LUMEN_USERS_USE_CASE';
export interface IFindEligibleLumenUsersUseCase {
  execute(activeSince: Date): Promise<UserLumenScheduleDto[]>;
}

export const FIND_USERS_SCHEDULED_FOR_LUMEN_HOUR_USE_CASE = 'FIND_USERS_SCHEDULED_FOR_LUMEN_HOUR_USE_CASE';
export interface IFindUsersScheduledForLumenHourUseCase {
  execute(utcHour: number, activeSince: Date): Promise<string[]>;
}

export const UPDATE_USER_LUMEN_SCHEDULE_USE_CASE = 'UPDATE_USER_LUMEN_SCHEDULE_USE_CASE';
export interface IUpdateUserLumenScheduleUseCase {
  execute(input: UpdateUserLumenScheduleInput): Promise<void>;
}

export const CLAIM_USER_LUMEN_MATCH_SLOT_USE_CASE = 'CLAIM_USER_LUMEN_MATCH_SLOT_USE_CASE';
export interface IClaimUserLumenMatchSlotUseCase {
  execute(userId: string, utcHour: number, maxDailyQuota: number): Promise<boolean>;
}

export const INCREMENT_USER_LUMEN_GENERATED_TODAY_USE_CASE = 'INCREMENT_USER_LUMEN_GENERATED_TODAY_USE_CASE';
export interface IIncrementUserLumenGeneratedTodayUseCase {
  execute(userId: string, maxDailyQuota: number): Promise<boolean>;
}

export const SET_USER_LUMEN_ENABLED_USE_CASE = 'SET_USER_LUMEN_ENABLED_USE_CASE';
export interface ISetUserLumenEnabledUseCase {
  execute(userId: string, enabled: boolean): Promise<UserLumenScheduleDto>;
}
