import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { LumenGenerateJobPayload } from '../../application/interfaces/lumen-queue-bridge.interface';
import {
  GENERATE_LUMEN_RECOMMENDATION_USE_CASE,
  IGenerateLumenRecommendationUseCase,
  IRunLumenHourlyDispatcherUseCase,
  IRunLumenHourlyPlannerUseCase,
  ISweepExpiredLumenRecommendationsUseCase,
  RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE,
  RUN_LUMEN_HOURLY_PLANNER_USE_CASE,
  SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE,
} from '../../application/interfaces/lumen-scheduler.use-cases.interface';
import { LUMEN_QUEUE_CONFIG } from './lumen-queue.constants';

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
    @Inject(RUN_LUMEN_HOURLY_PLANNER_USE_CASE)
    private readonly _runPlannerUseCase: IRunLumenHourlyPlannerUseCase,
    @Inject(RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE)
    private readonly _runDispatcherUseCase: IRunLumenHourlyDispatcherUseCase,
    @Inject(GENERATE_LUMEN_RECOMMENDATION_USE_CASE)
    private readonly _generateRecommendationUseCase: IGenerateLumenRecommendationUseCase,
    @Inject(SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE)
    private readonly _sweepExpiredUseCase: ISweepExpiredLumenRecommendationsUseCase,
  ) {
    super();
  }

  async process(job: Job<LumenGenerateJobPayload | Record<string, never>>): Promise<void> {
    const now = new Date();

    switch (job.name) {
      case LUMEN_QUEUE_CONFIG.PLANNER_JOB_NAME: {
        const reconciledCount = await this._runPlannerUseCase.execute(now);
        this._logger.log(`Lumen hourly planner reconciled ${reconciledCount} user schedules.`);
        return;
      }
      case LUMEN_QUEUE_CONFIG.DISPATCHER_JOB_NAME: {
        const dispatchedCount = await this._runDispatcherUseCase.execute(now);
        this._logger.log(`Lumen hourly dispatcher enqueued ${dispatchedCount} generation jobs.`);
        return;
      }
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
}
