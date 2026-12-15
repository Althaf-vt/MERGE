jest.mock('@nestjs/bullmq', () => ({
  Processor: () => () => undefined,
  WorkerHost: class {},
  InjectQueue: () => () => undefined,
}));

import { Job } from 'bullmq';
import {
  IUserLumenFacade,
  UserLumenScheduleDto,
} from '../../../../users/application/interfaces/user-lumen-facade.interface';
import { GenerateLumenRecommendationInput } from '../../../application/interfaces/lumen-scheduler.use-cases.interface';
import { LumenGenerateJobPayload } from '../bullmq-lumen-queue.bridge';
import { LUMEN_QUEUE_CONFIG } from '../lumen-queue.constants';
import { LumenSchedulerProcessor } from '../lumen-scheduler.processor';

describe('LumenSchedulerProcessor', () => {
  it('runs hourly planner only for users whose localDate crossed midnight', async () => {
    const findEligibleLumenUsers = jest.fn().mockResolvedValue([
      {
        userId: 'user-needs-reset',
        lumenEnabled: true,
        timezone: 'UTC',
        dailyMatchHours: [],
        lumenRecommendationGeneratedToday: 1,
        lastLumenResetLocalDate: '1999-01-01',
        castingDirectorCompleted: true,
        isKycApproved: true,
        isAccountActive: true,
        lastLogin: new Date(),
      } satisfies UserLumenScheduleDto,
    ]);
    const reconcileExecute = jest.fn().mockResolvedValue(undefined);
    const processor = new LumenSchedulerProcessor(
      { findEligibleLumenUsers } as unknown as IUserLumenFacade,
      { execute: reconcileExecute },
      { execute: jest.fn() },
      { execute: jest.fn() },
      { enqueueGenerateRecommendation: jest.fn() },
    );

    await processor.process({ name: LUMEN_QUEUE_CONFIG.PLANNER_JOB_NAME, data: {} } as Job<Record<string, never>>);
    expect(reconcileExecute).toHaveBeenCalledWith('user-needs-reset', expect.any(Date));
  });

  it('dispatches generate jobs for users scheduled in the current UTC hour', async () => {
    const findUsersScheduledForUtcHour = jest.fn().mockResolvedValue(['user-1', 'user-2']);
    const enqueueGenerateRecommendation = jest.fn().mockResolvedValue(undefined);
    const processor = new LumenSchedulerProcessor(
      { findUsersScheduledForUtcHour } as unknown as IUserLumenFacade,
      { execute: jest.fn() },
      { execute: jest.fn() },
      { execute: jest.fn() },
      { enqueueGenerateRecommendation },
    );

    await processor.process({ name: LUMEN_QUEUE_CONFIG.DISPATCHER_JOB_NAME, data: {} } as Job<Record<string, never>>);
    expect(enqueueGenerateRecommendation).toHaveBeenCalledTimes(2);
  });

  it('processes generate-lumen-recommendation and expiry sweep jobs', async () => {
    const generateExecute = jest
      .fn<
        Promise<{ generated: boolean; recommendationId: string | null; reason: string }>,
        [GenerateLumenRecommendationInput]
      >()
      .mockResolvedValue({ generated: true, recommendationId: 'rec-1', reason: 'generated' });
    const sweepExecute = jest.fn().mockResolvedValue(2);
    const processor = new LumenSchedulerProcessor(
      {} as IUserLumenFacade,
      { execute: jest.fn() },
      { execute: generateExecute },
      { execute: sweepExecute },
      { enqueueGenerateRecommendation: jest.fn() },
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

    await processor.process({ name: LUMEN_QUEUE_CONFIG.EXPIRY_SWEEP_JOB_NAME, data: {} } as Job<Record<string, never>>);
    expect(sweepExecute).toHaveBeenCalledWith(expect.any(Date));
  });
});
