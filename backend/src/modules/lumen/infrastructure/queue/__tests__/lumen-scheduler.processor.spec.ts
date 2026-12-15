jest.mock('@nestjs/bullmq', () => ({
  Processor: () => () => undefined,
  WorkerHost: class {},
  InjectQueue: () => () => undefined,
}));

import { Job } from 'bullmq';
import {
  GenerateLumenRecommendationInput,
  GenerateLumenRecommendationResult,
} from '../../../application/interfaces/lumen-scheduler.use-cases.interface';
import { LumenGenerateJobPayload } from '../../../application/interfaces/lumen-queue-bridge.interface';
import { LUMEN_QUEUE_CONFIG } from '../lumen-queue.constants';
import { LumenSchedulerProcessor } from '../lumen-scheduler.processor';

describe('LumenSchedulerProcessor', () => {
  it('delegates hourly planner and dispatcher jobs to their application use cases', async () => {
    const plannerExecute = jest.fn<Promise<number>, [Date | undefined]>().mockResolvedValue(3);
    const dispatcherExecute = jest.fn<Promise<number>, [Date | undefined]>().mockResolvedValue(2);
    const processor = new LumenSchedulerProcessor(
      { execute: plannerExecute },
      { execute: dispatcherExecute },
      { execute: jest.fn() },
      { execute: jest.fn() },
    );

    await processor.process({ name: LUMEN_QUEUE_CONFIG.PLANNER_JOB_NAME, data: {} } as Job<Record<string, never>>);
    expect(plannerExecute).toHaveBeenCalledTimes(1);
    expect(plannerExecute.mock.calls[0][0]).toBeInstanceOf(Date);

    await processor.process({ name: LUMEN_QUEUE_CONFIG.DISPATCHER_JOB_NAME, data: {} } as Job<Record<string, never>>);
    expect(dispatcherExecute).toHaveBeenCalledTimes(1);
    expect(dispatcherExecute.mock.calls[0][0]).toBeInstanceOf(Date);
  });

  it('processes generate-lumen-recommendation and expiry sweep jobs and ignores malformed payloads', async () => {
    const generateExecute = jest
      .fn<Promise<GenerateLumenRecommendationResult>, [GenerateLumenRecommendationInput]>()
      .mockResolvedValue({ generated: true, recommendationId: 'rec-1', reason: 'generated' });
    const sweepExecute = jest.fn<Promise<number>, [Date | undefined]>().mockResolvedValue(2);
    const processor = new LumenSchedulerProcessor(
      { execute: jest.fn() },
      { execute: jest.fn() },
      { execute: generateExecute },
      { execute: sweepExecute },
    );

    await processor.process({
      name: LUMEN_QUEUE_CONFIG.GENERATE_RECOMMENDATION_JOB_NAME,
      data: { userId: 'user-1', scheduledUtcHour: 11 },
    } as Job<LumenGenerateJobPayload>);
    expect(generateExecute).toHaveBeenCalledTimes(1);
    const callArg = generateExecute.mock.calls[0][0];
    expect(callArg.userId).toBe('user-1');
    expect(callArg.scheduledUtcHour).toBe(11);
    expect(callArg.now).toBeInstanceOf(Date);

    // Malformed payload without numeric scheduledUtcHour should be ignored
    await processor.process({
      name: LUMEN_QUEUE_CONFIG.GENERATE_RECOMMENDATION_JOB_NAME,
      data: { userId: 'user-1' } as unknown as LumenGenerateJobPayload,
    } as Job<LumenGenerateJobPayload>);
    expect(generateExecute).toHaveBeenCalledTimes(1);

    await processor.process({ name: LUMEN_QUEUE_CONFIG.EXPIRY_SWEEP_JOB_NAME, data: {} } as Job<Record<string, never>>);
    expect(sweepExecute).toHaveBeenCalledWith(expect.any(Date));
  });
});
