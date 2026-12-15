jest.mock('@nestjs/event-emitter', () => ({
  OnEvent: () => () => undefined,
}));

import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import { LUMEN_PREREQ_EVENTS } from '../../../../../shared/domain/events/lumen-prereq-events.contract';
import { IBillingSubscriptionFacade } from '../../../../billing/application/interfaces/billing-facades.interface';
import { IDiscoveryFacade } from '../../../../discovery/application/interfaces/discovery-facade.interface';
import { ISystemSettingsFacade } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import {
  IUserLumenFacade,
  UserLumenScheduleDto,
} from '../../../../users/application/interfaces/user-lumen-facade.interface';
import { LumenRecommendation } from '../../../domain/entities/lumen-recommendation.entity';
import { LumenActivityEventType } from '../../../domain/enums/lumen.enums';
import { ILumenActivityLogRepository } from '../../../domain/interfaces/lumen-activity-log-repository.interface';
import { ILumenRecommendationRepository } from '../../../domain/interfaces/lumen-recommendation-repository.interface';
import { LUMEN_APPLICATION_CONSTANTS } from '../../constants/lumen-application.constants';
import { ILumenAiService } from '../../interfaces/lumen-ai-service.interface';
import { LumenPrereqEventsListener } from '../../listeners/lumen-prereq-events.listener';
import { GenerateLumenRecommendationUseCase } from '../generate-lumen-recommendation.use-case';
import { ReconcileUserDailyScheduleUseCase } from '../reconcile-user-daily-schedule.use-case';
import { RunLumenHourlyDispatcherUseCase } from '../run-lumen-hourly-dispatcher.use-case';
import { RunLumenHourlyPlannerUseCase } from '../run-lumen-hourly-planner.use-case';
import { SweepExpiredLumenRecommendationsUseCase } from '../sweep-expired-lumen-recommendations.use-case';

function buildSchedule(overrides: Partial<UserLumenScheduleDto> = {}): UserLumenScheduleDto {
  return {
    userId: 'user-a',
    lumenEnabled: true,
    timezone: 'Asia/Kolkata',
    dailyMatchHours: [10],
    lumenRecommendationGeneratedToday: 0,
    lastLumenResetLocalDate: '2026-12-15',
    castingDirectorCompleted: true,
    isKycApproved: true,
    isAccountActive: true,
    lastLogin: new Date('2026-12-15T05:00:00.000Z'),
    ...overrides,
  };
}

describe('Lumen scheduler use cases & prereq listener', () => {
  const now = new Date('2026-12-15T08:00:00.000Z');

  it('reconciles daily schedule for active eligible user and skips dormant users', async () => {
    const updateDailySchedule = jest.fn().mockResolvedValue(undefined);
    const getUserLumenSchedule = jest.fn().mockResolvedValue(buildSchedule());
    const userLumenFacade = { getUserLumenSchedule, updateDailySchedule } as unknown as IUserLumenFacade;
    const systemSettingsFacade = {
      getAiFeaturesPolicy: jest.fn().mockResolvedValue({
        lumenEnabled: true,
        lumenFreeDailyQuota: 1,
        lumenPremiumDailyQuota: 5,
      }),
    } as unknown as ISystemSettingsFacade;
    const billingFacade = {
      hasEntitlement: jest.fn().mockResolvedValue(true),
    } as unknown as IBillingSubscriptionFacade;
    const createActivityLog = jest.fn().mockResolvedValue(undefined);
    const activityRepo = {
      create: createActivityLog,
    } as unknown as ILumenActivityLogRepository;

    const useCase = new ReconcileUserDailyScheduleUseCase(
      userLumenFacade,
      systemSettingsFacade,
      billingFacade,
      activityRepo,
    );

    await useCase.execute('user-a', now);
    expect(updateDailySchedule).toHaveBeenCalledTimes(1);
    expect(createActivityLog).toHaveBeenCalledTimes(1);

    // Dormant user (> 30d inactive) should be skipped
    getUserLumenSchedule.mockResolvedValueOnce(buildSchedule({ lastLogin: new Date('2026-10-01T00:00:00.000Z') }));
    await useCase.execute('user-a', now);
    expect(updateDailySchedule).toHaveBeenCalledTimes(1);
  });

  it('skips generation on backlog cap and preserves quota on NO_ELIGIBLE_CANDIDATE', async () => {
    const incrementLumenGeneratedToday = jest.fn().mockResolvedValue(true);
    const userLumenFacade = {
      getUserLumenSchedule: jest.fn().mockResolvedValue(buildSchedule()),
      claimLumenMatchSlot: jest.fn().mockResolvedValue(true),
      incrementLumenGeneratedToday,
    } as unknown as IUserLumenFacade;
    const systemSettingsFacade = {
      getAiFeaturesPolicy: jest.fn().mockResolvedValue({
        lumenEnabled: true,
        lumenDraftGenerationEnabled: true,
        lumenFreeDailyQuota: 1,
        lumenPremiumDailyQuota: 5,
        lumenRecommendationExpiryHours: 48,
        lumenMaxPendingBacklog: 5,
      }),
      getNotificationPolicy: jest.fn().mockResolvedValue({
        recommendationRemindersEnabled: true,
      }),
    } as unknown as ISystemSettingsFacade;
    const billingFacade = {
      hasEntitlement: jest.fn().mockResolvedValue(false),
    } as unknown as IBillingSubscriptionFacade;
    const discoveryFacade = {
      findVectorCandidatesForPreferences: jest.fn().mockResolvedValue({
        userContext: {
          id: 'user-a',
          genderIdentity: 'Woman',
          sexualOrientation: 'Bisexual',
          age: 28,
          outnessLevel: 4,
          relationshipGoal: 'LONG_TERM',
          openToAdoption: 'YES',
          immigrationReady: 'OPEN',
          preference: null,
        },
        candidates: [
          {
            id: 'user-b',
            displayName: 'Kabir',
            age: 30,
            city: 'Mumbai',
            state: 'MH',
            country: 'India',
            distanceKm: 5,
            matchScore: 90,
            genderIdentity: 'Man',
            sexualOrientation: 'Straight',
            outnessLevel: 4,
            relationshipGoal: 'LONG_TERM',
            openToAdoption: 'YES',
            immigrationReady: 'OPEN',
            preference: null,
          },
        ],
      }),
      doesProfileMatchPreferences: jest.fn().mockReturnValue(false),
    } as unknown as IDiscoveryFacade;
    const publicProfileFacade = {
      getPublicProfile: jest.fn(),
    } as unknown as IPublicProfileFacade;
    const aiService = { generateInsights: jest.fn() } as unknown as ILumenAiService;
    const countPendingForUser = jest.fn().mockResolvedValue(5);
    const recRepo = {
      countPendingForUser,
      findCandidateIdsForUser: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
    } as unknown as ILumenRecommendationRepository;
    const activityRepo = {
      create: jest.fn().mockResolvedValue(undefined),
    } as unknown as ILumenActivityLogRepository;

    const useCase = new GenerateLumenRecommendationUseCase(
      userLumenFacade,
      systemSettingsFacade,
      billingFacade,
      discoveryFacade,
      publicProfileFacade,
      aiService,
      recRepo,
      activityRepo,
    );

    const backlogResult = await useCase.execute({ userId: 'user-a', scheduledUtcHour: 10, now });
    expect(backlogResult.generated).toBe(false);
    expect(backlogResult.reason).toBe(LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.PENDING_BACKLOG_FULL);

    countPendingForUser.mockResolvedValueOnce(1);
    const noMatchResult = await useCase.execute({ userId: 'user-a', scheduledUtcHour: 10, now });
    expect(noMatchResult.generated).toBe(false);
    expect(noMatchResult.reason).toBe(LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.NO_ELIGIBLE_CANDIDATE);
    expect(incrementLumenGeneratedToday).not.toHaveBeenCalled();
  });

  it('generates recommendation, increments quota, and logs GENERATED on mutual match', async () => {
    const incrementLumenGeneratedToday = jest.fn().mockResolvedValue(true);
    const userLumenFacade = {
      getUserLumenSchedule: jest.fn().mockResolvedValue(buildSchedule()),
      claimLumenMatchSlot: jest.fn().mockResolvedValue(true),
      incrementLumenGeneratedToday,
    } as unknown as IUserLumenFacade;
    const systemSettingsFacade = {
      getAiFeaturesPolicy: jest.fn().mockResolvedValue({
        lumenEnabled: true,
        lumenDraftGenerationEnabled: true,
        lumenFreeDailyQuota: 1,
        lumenPremiumDailyQuota: 5,
        lumenRecommendationExpiryHours: 48,
        lumenMaxPendingBacklog: 5,
      }),
      getNotificationPolicy: jest.fn().mockResolvedValue({
        recommendationRemindersEnabled: true,
      }),
    } as unknown as ISystemSettingsFacade;
    const billingFacade = {
      hasEntitlement: jest.fn().mockResolvedValue(false),
    } as unknown as IBillingSubscriptionFacade;
    const discoveryFacade = {
      findVectorCandidatesForPreferences: jest.fn().mockResolvedValue({
        userContext: {
          id: 'user-a',
          genderIdentity: 'Woman',
          sexualOrientation: 'Bisexual',
          age: 28,
          outnessLevel: 4,
          relationshipGoal: 'LONG_TERM',
          openToAdoption: 'YES',
          immigrationReady: 'OPEN',
          preference: null,
        },
        candidates: [
          {
            id: 'user-b',
            displayName: 'Kabir',
            age: 30,
            city: 'Mumbai',
            state: 'MH',
            country: 'India',
            distanceKm: 5,
            matchScore: 92,
            genderIdentity: 'Man',
            sexualOrientation: 'Straight',
            outnessLevel: 4,
            relationshipGoal: 'LONG_TERM',
            openToAdoption: 'YES',
            immigrationReady: 'OPEN',
            preference: null,
          },
        ],
      }),
      doesProfileMatchPreferences: jest.fn().mockReturnValue(true),
    } as unknown as IDiscoveryFacade;
    const publicProfileFacade = {
      getPublicProfile: jest.fn().mockImplementation((id: string) =>
        Promise.resolve({
          id,
          displayName: id === 'user-a' ? 'Meera' : 'Kabir',
          age: 29,
          city: 'Mumbai',
          country: 'India',
          bio: 'Coffee lover',
          occupation: 'Architect',
          interests: ['Coffee'],
          selectedTraits: ['Warm'],
          relationshipGoal: 'LONG_TERM',
          profilePhotoUrl: 'photos/p1.jpg',
        }),
      ),
    } as unknown as IPublicProfileFacade;
    const aiService = {
      generateInsights: jest.fn().mockResolvedValue({
        assessment: 'Great mutual fit.',
        compatibilityHighlights: ['Shared interests: Coffee'],
        selectionReasons: ['Strong alignment'],
        alignmentAreas: ['Communication'],
        draftMessage: 'Hi Kabir!',
        aiFallbackUsed: false,
        modelUsed: 'gemini-3.8-flash',
      }),
    } as unknown as ILumenAiService;
    const recRepo = {
      countPendingForUser: jest.fn().mockResolvedValue(0),
      findCandidateIdsForUser: jest.fn().mockResolvedValue([]),
      create: jest
        .fn()
        .mockImplementation((entity: LumenRecommendation) =>
          Promise.resolve(new LumenRecommendation({ ...entity.toJSON(), id: 'rec-123' })),
        ),
    } as unknown as ILumenRecommendationRepository;
    const createActivityLog = jest.fn().mockResolvedValue(undefined);
    const activityRepo = {
      create: createActivityLog,
    } as unknown as ILumenActivityLogRepository;

    const useCase = new GenerateLumenRecommendationUseCase(
      userLumenFacade,
      systemSettingsFacade,
      billingFacade,
      discoveryFacade,
      publicProfileFacade,
      aiService,
      recRepo,
      activityRepo,
    );

    const result = await useCase.execute({ userId: 'user-a', scheduledUtcHour: 10, now });
    expect(result).toEqual({
      generated: true,
      recommendationId: 'rec-123',
      reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.GENERATED,
    });
    expect(incrementLumenGeneratedToday).toHaveBeenCalledWith('user-a', 1);
    expect(createActivityLog).toHaveBeenCalledWith(
      expect.objectContaining({ eventType: LumenActivityEventType.GENERATED }),
    );
  });

  it('sweeps overdue pending recommendations and handles LUMEN_PREREQ_EVENTS', async () => {
    const recRepo = {
      expireOverduePending: jest.fn().mockResolvedValue(4),
    } as unknown as ILumenRecommendationRepository;
    const sweepUseCase = new SweepExpiredLumenRecommendationsUseCase(recRepo);
    expect(await sweepUseCase.execute(now)).toBe(4);

    const reconcileExecute = jest.fn().mockResolvedValue(undefined);
    const listener = new LumenPrereqEventsListener({ execute: reconcileExecute });

    await listener.handleCastingDirectorCompleted({
      eventName: LUMEN_PREREQ_EVENTS.CASTING_DIRECTOR_COMPLETED,
      occuredOn: now,
      userId: 'user-a',
    });
    expect(reconcileExecute).toHaveBeenCalledWith('user-a');

    await listener.handleSubscriptionActivated({
      eventName: LUMEN_PREREQ_EVENTS.SUBSCRIPTION_ACTIVATED,
      occuredOn: now,
      userId: 'user-b',
      subscriptionId: 'sub-1',
      planId: 'plan-1',
      entitlements: [SubscriptionEntitlement.SCENE_PARTNER_ACCESS],
    });
    expect(reconcileExecute).toHaveBeenCalledTimes(1);

    await listener.handleSubscriptionActivated({
      eventName: LUMEN_PREREQ_EVENTS.SUBSCRIPTION_ACTIVATED,
      occuredOn: now,
      userId: 'user-b',
      subscriptionId: 'sub-2',
      planId: 'plan-2',
      entitlements: [SubscriptionEntitlement.LUMEN_HIGH_QUOTA],
    });
    expect(reconcileExecute).toHaveBeenCalledWith('user-b');
  });

  it('runs hourly planner for midnight-crossed users and dispatches bulk jobs', async () => {
    const findEligibleLumenUsers = jest
      .fn()
      .mockResolvedValue([
        buildSchedule({ userId: 'user-needs-reset', timezone: 'UTC', lastLumenResetLocalDate: '2026-12-14' }),
        buildSchedule({ userId: 'user-already-reset', timezone: 'UTC', lastLumenResetLocalDate: '2026-12-15' }),
      ]);
    const findUsersScheduledForUtcHour = jest.fn().mockResolvedValue(['user-1', 'user-2']);
    const userLumenFacade = {
      findEligibleLumenUsers,
      findUsersScheduledForUtcHour,
    } as unknown as IUserLumenFacade;

    const reconcileExecute = jest.fn().mockResolvedValue(undefined);
    const planner = new RunLumenHourlyPlannerUseCase(userLumenFacade, { execute: reconcileExecute });
    const reconciledCount = await planner.execute(now);
    expect(reconciledCount).toBe(1);
    expect(reconcileExecute).toHaveBeenCalledWith('user-needs-reset', now);

    const enqueueGenerateRecommendationsBulk = jest.fn().mockResolvedValue(undefined);
    const dispatcher = new RunLumenHourlyDispatcherUseCase(userLumenFacade, {
      enqueueGenerateRecommendation: jest.fn(),
      enqueueGenerateRecommendationsBulk,
    });
    const dispatchedCount = await dispatcher.execute(now);
    expect(dispatchedCount).toBe(2);
    expect(enqueueGenerateRecommendationsBulk).toHaveBeenCalledWith([
      { userId: 'user-1', utcHour: 8, utcDateKey: '2026-12-15' },
      { userId: 'user-2', utcHour: 8, utcDateKey: '2026-12-15' },
    ]);
  });
});
