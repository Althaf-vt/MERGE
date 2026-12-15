export interface LocalClockParts {
  localDate: string;
  localHour: number;
}

export interface ReconcileScheduleInput {
  timezone: string;
  targetQuota: number;
  generatedToday: number;
  existingDailyMatchHours: number[];
  lastLumenResetLocalDate: string | null;
  now?: Date;
  randomFn?: () => number;
}

export interface ReconcileScheduleResult {
  dailyMatchHours: number[];
  localDate: string;
  resetDailyCounter: boolean;
}
