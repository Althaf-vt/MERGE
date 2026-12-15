import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  ILumenQueueBridge,
  LumenBulkGenerateJobItem,
  LumenGenerateJobPayload,
} from '../../application/interfaces/lumen-queue-bridge.interface';
import { LUMEN_QUEUE_CONFIG } from './lumen-queue.constants';

@Injectable()
export class BullMqLumenQueueBridge implements ILumenQueueBridge, OnModuleInit {
  private readonly _logger = new Logger(BullMqLumenQueueBridge.name);

  constructor(
    @InjectQueue(LUMEN_QUEUE_CONFIG.QUEUE_NAME)
    private readonly _queue: Queue<LumenGenerateJobPayload | Record<string, never>, void>,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await Promise.all([
        this._queue.upsertJobScheduler(
          LUMEN_QUEUE_CONFIG.PLANNER_SCHEDULER_ID,
          { pattern: LUMEN_QUEUE_CONFIG.PLANNER_CRON_PATTERN },
          { name: LUMEN_QUEUE_CONFIG.PLANNER_JOB_NAME, data: {} },
        ),
        this._queue.upsertJobScheduler(
          LUMEN_QUEUE_CONFIG.DISPATCHER_SCHEDULER_ID,
          { pattern: LUMEN_QUEUE_CONFIG.DISPATCHER_CRON_PATTERN },
          { name: LUMEN_QUEUE_CONFIG.DISPATCHER_JOB_NAME, data: {} },
        ),
        this._queue.upsertJobScheduler(
          LUMEN_QUEUE_CONFIG.EXPIRY_SWEEP_SCHEDULER_ID,
          { pattern: LUMEN_QUEUE_CONFIG.EXPIRY_SWEEP_CRON_PATTERN },
          { name: LUMEN_QUEUE_CONFIG.EXPIRY_SWEEP_JOB_NAME, data: {} },
        ),
      ]);
    } catch (error: unknown) {
      this._logger.warn(`Failed to register Lumen recurring BullMQ schedules: ${getErrorMessage(error)}`);
    }
  }

  async enqueueGenerateRecommendation(userId: string, utcHour: number, utcDateKey: string): Promise<void> {
    const jobId = `${LUMEN_QUEUE_CONFIG.GENERATE_JOB_ID_PREFIX}-${userId}-${utcDateKey}-${utcHour}`;
    await this._queue.add(
      LUMEN_QUEUE_CONFIG.GENERATE_RECOMMENDATION_JOB_NAME,
      { userId, scheduledUtcHour: utcHour },
      { jobId },
    );
  }

  async enqueueGenerateRecommendationsBulk(items: LumenBulkGenerateJobItem[]): Promise<void> {
    if (items.length === 0) return;

    await this._queue.addBulk(
      items.map((item) => ({
        name: LUMEN_QUEUE_CONFIG.GENERATE_RECOMMENDATION_JOB_NAME,
        data: { userId: item.userId, scheduledUtcHour: item.utcHour },
        opts: {
          jobId: `${LUMEN_QUEUE_CONFIG.GENERATE_JOB_ID_PREFIX}-${item.userId}-${item.utcDateKey}-${item.utcHour}`,
        },
      })),
    );
  }
}
