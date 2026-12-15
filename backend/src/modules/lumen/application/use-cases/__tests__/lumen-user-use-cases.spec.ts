import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { IBillingSubscriptionFacade } from '../../../../billing/application/interfaces/billing-facades.interface';
import { IConnectionsFacade } from '../../../../connections/application/interfaces/connections-facade.interface';
import { ISystemSettingsFacade } from '../../../../system-settings/application/interfaces/system-settings-facade.interface';
import { IMediaFacade } from '../../../../users/application/interfaces/media-facade.interface';
import { IPublicProfileFacade } from '../../../../users/application/interfaces/public-profile-facade.interface';
import { IUserLumenFacade } from '../../../../users/application/interfaces/user-lumen-facade.interface';
import { LUMEN_TIME_CONSTANTS } from '../../../domain/constants/lumen.constants';
import { LumenRecommendation } from '../../../domain/entities/lumen-recommendation.entity';
import { LumenActivityEventType, LumenRecommendationStatus } from '../../../domain/enums/lumen.enums';
import { ILumenActivityLogRepository } from '../../../domain/interfaces/lumen-activity-log-repository.interface';
import { ILumenRecommendationRepository } from '../../../domain/interfaces/lumen-recommendation-repository.interface';
import { IReconcileUserDailyScheduleUseCase } from '../../interfaces/lumen-scheduler.use-cases.interface';
import {
  ApproveLumenRecommendationUseCase,
  DiscardLumenRecommendationUseCase,
} from '../act-on-lumen-recommendation.use-cases';
import { GetUserLumenDetailUseCase, GetUserLumenFeedUseCase } from '../get-user-lumen-recommendations.use-cases';
import { ToggleUserLumenUseCase } from '../toggle-user-lumen.use-case';

function buildRecommendation(
  overrides?: Partial<{ status: LumenRecommendationStatus; expiresAt: Date }>,
): LumenRecommendation {
  return new LumenRecommendation({
    id: 'rec-1',
    recommendationCode: 'MRG-LMN-20261215-0001',
    userId: 'user-1',
    candidateId: 'cand-1',
    matchScore: 92,
    assessment: 'Strong mutual alignment.',
    compatibilityHighlights: ['Shared goals'],
    selectionReasons: ['High vector score'],
    alignmentAreas: ['Communication'],
    initialDraftMessage: 'Hi there!',
    aiFallbackUsed: false,
    modelUsed: 'gemini-2.5-flash',
    status: overrides?.status ?? LumenRecommendationStatus.PENDING,
    finalSentMessage: null,
    draftEdited: false,
    resultingConnectionId: null,
    isInstantMatch: false,
    actedAt: null,
    expiresAt: overrides?.expiresAt ?? new Date(Date.now() + LUMEN_TIME_CONSTANTS.MS_PER_HOUR),
    scheduledForLocalDate: '2026-12-15',
    scheduledUtcHour: 11,
  });
}

describe('User Lumen use cases', () => {
  it('ToggleUserLumenUseCase reconciles schedule when enabled and clears hours when disabled', async () => {
    const userLumenFacade = {
      setLumenEnabled: jest.fn().mockResolvedValue({}),
      getUserLumenSchedule: jest.fn().mockResolvedValue({ dailyMatchHours: [10, 14] }),
    } as unknown as jest.Mocked<IUserLumenFacade>;

    const executeMock = jest.fn().mockResolvedValue(undefined);
    const reconcileUseCase = {
      execute: executeMock,
    } as unknown as jest.Mocked<IReconcileUserDailyScheduleUseCase>;

    const useCase = new ToggleUserLumenUseCase(userLumenFacade, reconcileUseCase);

    const enabledRes = await useCase.execute('user-1', { enabled: true });
    expect(executeMock).toHaveBeenCalledWith('user-1');
    expect(enabledRes).toEqual({ lumenEnabled: true, dailyMatchHours: [10, 14] });

    const disabledRes = await useCase.execute('user-1', { enabled: false });
    expect(disabledRes).toEqual({ lumenEnabled: false, dailyMatchHours: [] });
  });

  it('GetUserLumenFeedUseCase returns paginated recommendations and quota status', async () => {
    const rec = buildRecommendation();
    const recRepo = {
      findPaginatedForUser: jest.fn().mockResolvedValue({
        items: [rec],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      }),
      countPendingForUser: jest.fn().mockResolvedValue(1),
    } as unknown as jest.Mocked<ILumenRecommendationRepository>;

    const userLumenFacade = {
      getUserLumenSchedule: jest.fn().mockResolvedValue({
        lumenEnabled: true,
        lumenRecommendationGeneratedToday: 1,
      }),
    } as unknown as jest.Mocked<IUserLumenFacade>;

    const settingsFacade = {
      getAiFeaturesPolicy: jest.fn().mockResolvedValue({
        lumenFreeDailyQuota: 1,
        lumenPremiumDailyQuota: 5,
        lumenMaxPendingBacklog: 5,
      }),
    } as unknown as jest.Mocked<ISystemSettingsFacade>;

    const hasEntitlementMock = jest.fn().mockResolvedValue(true);
    const billingFacade = {
      hasEntitlement: hasEntitlementMock,
    } as unknown as jest.Mocked<IBillingSubscriptionFacade>;

    const publicProfileFacade = {
      getPublicProfiles: jest.fn().mockResolvedValue(new Map()),
    } as unknown as jest.Mocked<IPublicProfileFacade>;

    const mediaFacade = {
      getPresignedMediaUrl: jest.fn(),
    } as unknown as jest.Mocked<IMediaFacade>;

    const useCase = new GetUserLumenFeedUseCase(
      recRepo,
      userLumenFacade,
      settingsFacade,
      billingFacade,
      publicProfileFacade,
      mediaFacade,
    );
    const result = await useCase.execute('user-1', {});

    expect(hasEntitlementMock).toHaveBeenCalledWith('user-1', SubscriptionEntitlement.LUMEN_HIGH_QUOTA);
    expect(result.items).toHaveLength(1);
    expect(result.quota).toEqual({
      lumenEnabled: true,
      dailyQuota: 5,
      generatedToday: 1,
      remainingToday: 4,
      pendingCount: 1,
      maxPendingBacklog: 5,
    });
  });

  it('GetUserLumenDetailUseCase hydrates candidate summary with presigned photo URL', async () => {
    const rec = buildRecommendation();
    const recRepo = {
      findByIdAndUserId: jest.fn().mockResolvedValue(rec),
    } as unknown as jest.Mocked<ILumenRecommendationRepository>;

    const publicProfileFacade = {
      getPublicProfiles: jest.fn().mockResolvedValue(
        new Map([
          [
            'cand-1',
            {
              id: 'cand-1',
              displayName: 'Alex',
              customLabel: null,
              profilePhotoUrl: 'raw-key.jpg',
              age: 29,
              city: 'Bengaluru',
              country: 'India',
              isKycVerified: true,
              isPhotoVerified: true,
              isInteractable: true,
            },
          ],
        ]),
      ),
    } as unknown as jest.Mocked<IPublicProfileFacade>;

    const mediaFacade = {
      getPresignedMediaUrl: jest.fn().mockResolvedValue('https://signed.example/raw-key.jpg'),
    } as unknown as jest.Mocked<IMediaFacade>;

    const useCase = new GetUserLumenDetailUseCase(recRepo, publicProfileFacade, mediaFacade);
    const detail = await useCase.execute('user-1', 'rec-1');

    expect(detail.recommendation.id).toBe('rec-1');
    expect(detail.candidate?.profilePhotoUrl).toBe('https://signed.example/raw-key.jpg');
  });

  it('ApproveLumenRecommendationUseCase sends connection request, updates aggregate, and logs activity', async () => {
    const rec = buildRecommendation();
    const recRepo = {
      findByIdAndUserId: jest.fn().mockResolvedValue(rec),
      update: jest.fn().mockImplementation((entity: LumenRecommendation) => Promise.resolve(entity)),
    } as unknown as jest.Mocked<ILumenRecommendationRepository>;

    const createActivityMock = jest.fn().mockResolvedValue(undefined);
    const activityRepo = {
      create: createActivityMock,
    } as unknown as jest.Mocked<ILumenActivityLogRepository>;

    const sendLumenConnectionRequestMock = jest.fn().mockResolvedValue({
      connectionId: 'conn-1',
      isMatch: true,
    });
    const connectionsFacade = {
      sendLumenConnectionRequest: sendLumenConnectionRequestMock,
    } as unknown as jest.Mocked<IConnectionsFacade>;

    const useCase = new ApproveLumenRecommendationUseCase(recRepo, activityRepo, connectionsFacade);
    const result = await useCase.execute('user-1', 'rec-1', { editedMessage: '  Custom opener!  ' });

    expect(sendLumenConnectionRequestMock).toHaveBeenCalledWith('user-1', 'cand-1', 'Custom opener!');
    expect(result.isMatch).toBe(true);
    expect(result.recommendation.status).toBe(LumenRecommendationStatus.APPROVED_AND_SENT);
    expect(result.recommendation.draftEdited).toBe(true);
    expect(createActivityMock).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: LumenActivityEventType.APPROVED,
      }),
    );
  });

  it('ApproveLumenRecommendationUseCase rejects expired recommendation before calling connections', async () => {
    const expiredRec = buildRecommendation({ expiresAt: new Date(Date.now() - LUMEN_TIME_CONSTANTS.MS_PER_MINUTE) });
    const recRepo = {
      findByIdAndUserId: jest.fn().mockResolvedValue(expiredRec),
    } as unknown as jest.Mocked<ILumenRecommendationRepository>;
    const activityRepo = {} as jest.Mocked<ILumenActivityLogRepository>;
    const sendLumenConnectionRequestMock = jest.fn();
    const connectionsFacade = {
      sendLumenConnectionRequest: sendLumenConnectionRequestMock,
    } as unknown as jest.Mocked<IConnectionsFacade>;

    const useCase = new ApproveLumenRecommendationUseCase(recRepo, activityRepo, connectionsFacade);
    await expect(useCase.execute('user-1', 'rec-1', {})).rejects.toThrow(DomainException);
    expect(sendLumenConnectionRequestMock).not.toHaveBeenCalled();
  });

  it('DiscardLumenRecommendationUseCase transitions recommendation to DISCARDED and logs activity', async () => {
    const rec = buildRecommendation();
    const recRepo = {
      findByIdAndUserId: jest.fn().mockResolvedValue(rec),
      update: jest.fn().mockImplementation((entity: LumenRecommendation) => Promise.resolve(entity)),
    } as unknown as jest.Mocked<ILumenRecommendationRepository>;
    const createActivityMock = jest.fn().mockResolvedValue(undefined);
    const activityRepo = {
      create: createActivityMock,
    } as unknown as jest.Mocked<ILumenActivityLogRepository>;

    const useCase = new DiscardLumenRecommendationUseCase(recRepo, activityRepo);
    const result = await useCase.execute('user-1', 'rec-1');

    expect(result.recommendation.status).toBe(LumenRecommendationStatus.DISCARDED);
    expect(createActivityMock).toHaveBeenCalledWith(
      expect.objectContaining({
        eventType: LumenActivityEventType.DISCARDED,
      }),
    );
  });
});
