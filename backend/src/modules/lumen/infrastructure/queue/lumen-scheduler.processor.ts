import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { IUserLumenFacade, USER_LUMEN_FACADE } from '../../../users/application/interfaces/user-lumen-facade.interface';
import { LUMEN_APPLICATION_CONSTANTS } from '../../application/constants/lumen-application.constants';
import {
  GENERATE_LUMEN_RECOMMENDATION_USE_CASE,
  IGenerateLumenRecommendationUseCase,
  IReconcileUserDailyScheduleUseCase,
  ISweepExpiredLumenRecommendationsUseCase,
  RECONCILE_USER_DAILY_SCHEDULE_USE_CASE,
  SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE,
} from '../../application/interfaces/lumen-scheduler.use-cases.interface';
import { LUMEN_POLICY } from '../../domain/constants/lumen.constants';
import { LumenSchedulePolicy } from '../../domain/policies/lumen-schedule.policy';
import { ILumenQueueBridge, LumenGenerateJobPayload } from './bullmq-lumen-queue.bridge';
import { LUMEN_QUEUE_BRIDGE, LUMEN_QUEUE_CONFIG } from './lumen-queue.constants';

@Processor(LUMEN_QUEUE_CONFIG.QUEUE_NAME, {
  concurrency: LUMEN_QUEUE_CONFIG.WORKER_CONCURRENCY,
  limiter: {
    max: LUMEN_QUEUE_CONFIG.RATE_LIMIT_MAX_JOBS,
    duration: LUMEN_QUEUE_CONFIG.RATE_LIMIT_DURATION_MS,
  },
})
export class LumenSchedulerProcessor extends WorkerHost {
  private readonly _logger = new Logger(LumenSchedulerProcessor.name);

  constructor(
    @Inject(USER_LUMEN_FACADE) private readonly _userLumenFacade: IUserLumenFacade,
    @Inject(RECONCILE_USER_DAILY_SCHEDULE_USE_CASE)
    private readonly _reconcileScheduleUseCase: IReconcileUserDailyScheduleUseCase,
    @Inject(GENERATE_LUMEN_RECOMMENDATION_USE_CASE)
    private readonly _generateRecommendationUseCase: IGenerateLumenRecommendationUseCase,
    @Inject(SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE)
    private readonly _sweepExpiredUseCase: ISweepExpiredLumenRecommendationsUseCase,
    @Inject(LUMEN_QUEUE_BRIDGE) private readonly _queueBridge: ILumenQueueBridge,
  ) {
    super();
  }

  async process(job: Job<LumenGenerateJobPayload | Record<string, never>>): Promise<void> {
    const now = new Date();

    switch (job.name) {
      case LUMEN_QUEUE_CONFIG.PLANNER_JOB_NAME:
        await this.runHourlyPlanner(now);
        return;
      case LUMEN_QUEUE_CONFIG.DISPATCHER_JOB_NAME:
        await this.runHourlyDispatcher(now);
        return;
      case LUMEN_QUEUE_CONFIG.GENERATE_RECOMMENDATION_JOB_NAME: {
        const payload = job.data as LumenGenerateJobPayload;
        if (!payload?.userId || typeof payload.scheduledUtcHour !== 'number') return;
        await this._generateRecommendationUseCase.execute({
          userId: payload.userId,
          scheduledUtcHour: payload.scheduledUtcHour,
          now,
        });
        return;
      }
      case LUMEN_QUEUE_CONFIG.EXPIRY_SWEEP_JOB_NAME: {
        const expiredCount = await this._sweepExpiredUseCase.execute(now);
        this._logger.log(`Swept ${expiredCount} expired Lumen recommendations.`);
        return;
      }
      default:
        this._logger.warn(`Received unknown Lumen queue job: ${job.name}`);
    }
  }

  private computeActiveSinceCutoff(now: Date): Date {
    return new Date(
      now.getTime() - LUMEN_POLICY.DORMANT_USER_MAX_INACTIVE_DAYS * LUMEN_APPLICATION_CONSTANTS.MS_PER_DAY,
    );
  }

  private async runHourlyPlanner(now: Date): Promise<void> {
    const activeSince = this.computeActiveSinceCutoff(now);
    const eligibleUsers = await this._userLumenFacade.findEligibleLumenUsers(activeSince);

    for (const user of eligibleUsers) {
      const { localDate } = LumenSchedulePolicy.getLocalClockParts(now, user.timezone);
      if (localDate !== user.lastLumenResetLocalDate) {
        await this._reconcileScheduleUseCase.execute(user.userId, now);
      }
    }
  }

  private async runHourlyDispatcher(now: Date): Promise<void> {
    const activeSince = this.computeActiveSinceCutoff(now);
    const currentUtcHour = now.getUTCHours();
    const utcDateKey = now.toISOString().slice(0, LUMEN_QUEUE_CONFIG.DATE_SLICE_END_INDEX);
    const userIds = await this._userLumenFacade.findUsersScheduledForUtcHour(currentUtcHour, activeSince);

    for (const userId of userIds) {
      await this._queueBridge.enqueueGenerateRecommendation(userId, currentUtcHour, utcDateKey);
    }
  }
}
