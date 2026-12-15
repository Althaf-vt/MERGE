export const RECONCILE_USER_DAILY_SCHEDULE_USE_CASE = 'RECONCILE_USER_DAILY_SCHEDULE_USE_CASE';
export interface IReconcileUserDailyScheduleUseCase {
  execute(userId: string, now?: Date): Promise<void>;
}

export const GENERATE_LUMEN_RECOMMENDATION_USE_CASE = 'GENERATE_LUMEN_RECOMMENDATION_USE_CASE';
export interface GenerateLumenRecommendationInput {
  userId: string;
  scheduledUtcHour?: number;
  now?: Date;
}

export interface GenerateLumenRecommendationResult {
  generated: boolean;
  recommendationId: string | null;
  reason: string;
}

export interface IGenerateLumenRecommendationUseCase {
  execute(input: GenerateLumenRecommendationInput): Promise<GenerateLumenRecommendationResult>;
}

export const SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE = 'SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE';
export interface ISweepExpiredLumenRecommendationsUseCase {
  execute(now?: Date): Promise<number>;
}

export const RUN_LUMEN_HOURLY_PLANNER_USE_CASE = 'RUN_LUMEN_HOURLY_PLANNER_USE_CASE';
export interface IRunLumenHourlyPlannerUseCase {
  execute(now?: Date): Promise<number>;
}

export const RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE = 'RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE';
export interface IRunLumenHourlyDispatcherUseCase {
  execute(now?: Date): Promise<number>;
}
