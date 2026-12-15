export const USER_LUMEN_FACADE = 'USER_LUMEN_FACADE';

export interface UserLumenScheduleDto {
  userId: string;
  lumenEnabled: boolean;
  timezone: string;
  dailyMatchHours: number[];
  lumenRecommendationGeneratedToday: number;
  lastLumenResetLocalDate: string | null;
  castingDirectorCompleted: boolean;
  isKycApproved: boolean;
  isAccountActive: boolean;
  lastLogin: Date | null;
}

export interface UpdateUserLumenScheduleInput {
  userId: string;
  dailyMatchHours: number[];
  resetLocalDate?: string | null;
  resetDailyCounter?: boolean;
}

export interface IUserLumenFacade {
  getUserLumenSchedule(userId: string): Promise<UserLumenScheduleDto | null>;
  findEligibleLumenUsers(activeSince: Date): Promise<UserLumenScheduleDto[]>;
  findUsersScheduledForUtcHour(utcHour: number, activeSince: Date): Promise<string[]>;
  updateDailySchedule(input: UpdateUserLumenScheduleInput): Promise<void>;
  claimLumenMatchSlot(userId: string, utcHour: number, maxDailyQuota: number): Promise<boolean>;
  incrementLumenGeneratedToday(userId: string, maxDailyQuota: number): Promise<boolean>;
  setLumenEnabled(userId: string, enabled: boolean): Promise<UserLumenScheduleDto>;
}
