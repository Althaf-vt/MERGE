import { LUMEN_APPLICATION_CONSTANTS, LUMEN_TIME_CONSTANTS } from '../../../domain/constants/lumen.constants';
import { LumenActivityLog } from '../../../domain/entities/lumen-activity-log.entity';
import { LumenRecommendation } from '../../../domain/entities/lumen-recommendation.entity';
import { LumenActivityEventType, LumenRecommendationStatus } from '../../../domain/enums/lumen.enums';
import { ILumenActivityLogRepository } from '../../../domain/interfaces/lumen-activity-log-repository.interface';
import { ILumenRecommendationRepository } from '../../../domain/interfaces/lumen-recommendation-repository.interface';
import { IGenerateLumenRecommendationUseCase } from '../../interfaces/lumen-scheduler.use-cases.interface';
import {
  GetAdminLumenActivityUseCase,
  GetAdminLumenAnalyticsUseCase,
  GetAdminLumenRecommendationsUseCase,
  TriggerAdminLumenForUserUseCase,
} from '../admin-lumen-management.use-cases';

describe('Admin Lumen management use cases', () => {
  it('GetAdminLumenRecommendationsUseCase delegates paginated filters and maps via DTO mapper', async () => {
    const rec = new LumenRecommendation({
      id: 'rec-admin-1',
      recommendationCode: 'MRG-LMN-20261215-0001',
      userId: 'user-1',
      candidateId: 'cand-1',
      matchScore: 90,
      assessment: 'Strong match.',
      compatibilityHighlights: ['Shared goals'],
      selectionReasons: ['High vector score'],
      alignmentAreas: ['Values'],
      initialDraftMessage: 'Hello!',
      aiFallbackUsed: false,
      modelUsed: 'gemini-2.5-flash',
      status: LumenRecommendationStatus.PENDING,
      finalSentMessage: null,
      draftEdited: false,
      resultingConnectionId: null,
      isInstantMatch: false,
      actedAt: null,
      expiresAt: new Date(Date.now() + LUMEN_TIME_CONSTANTS.MS_PER_HOUR),
      scheduledForLocalDate: '2026-12-15',
      scheduledUtcHour: 11,
    });

    const findPaginatedMock = jest.fn().mockResolvedValue({
      items: [rec],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
    const recRepo = {
      findPaginatedForAdmin: findPaginatedMock,
    } as unknown as jest.Mocked<ILumenRecommendationRepository>;

    const useCase = new GetAdminLumenRecommendationsUseCase(recRepo);
    const result = await useCase.execute({ status: LumenRecommendationStatus.PENDING });

    expect(findPaginatedMock).toHaveBeenCalledWith({
      userId: undefined,
      candidateId: undefined,
      status: LumenRecommendationStatus.PENDING,
      aiFallbackUsed: undefined,
      page: 1,
      limit: 20,
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe('rec-admin-1');
  });

  it('GetAdminLumenActivityUseCase delegates paginated filters and maps via DTO mapper', async () => {
    const log = new LumenActivityLog({
      id: 'log-1',
      userId: 'user-1',
      candidateId: null,
      eventType: LumenActivityEventType.GENERATED,
      metadata: { recommendationId: 'rec-1' },
    });

    const findPaginatedMock = jest.fn().mockResolvedValue({
      items: [log],
      total: 1,
      page: 2,
      limit: 10,
      totalPages: 1,
    });
    const activityRepo = {
      findPaginatedForAdmin: findPaginatedMock,
    } as unknown as jest.Mocked<ILumenActivityLogRepository>;

    const useCase = new GetAdminLumenActivityUseCase(activityRepo);
    const result = await useCase.execute({ page: 2, limit: 10, eventType: LumenActivityEventType.GENERATED });

    expect(findPaginatedMock).toHaveBeenCalledWith({
      userId: undefined,
      eventType: LumenActivityEventType.GENERATED,
      page: 2,
      limit: 10,
    });
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe('log-1');
  });

  it('GetAdminLumenAnalyticsUseCase computes approvalRate and combines event breakdown', async () => {
    const recRepo = {
      getAnalyticsSummary: jest.fn().mockResolvedValue({
        totalRecommendations: 4,
        pendingCount: 1,
        approvedCount: 2,
        discardedCount: 1,
        expiredCount: 0,
        instantMatchCount: 1,
        draftEditedCount: 1,
        aiFallbackCount: 0,
        averageMatchScore: 86.5,
      }),
    } as unknown as jest.Mocked<ILumenRecommendationRepository>;

    const activityRepo = {
      getEventBreakdown: jest.fn().mockResolvedValue([
        { eventType: LumenActivityEventType.GENERATED, count: 4 },
        { eventType: LumenActivityEventType.APPROVED, count: 2 },
      ]),
    } as unknown as jest.Mocked<ILumenActivityLogRepository>;

    const useCase = new GetAdminLumenAnalyticsUseCase(recRepo, activityRepo);
    const analytics = await useCase.execute();

    expect(analytics.approvalRate).toBe(50);
    expect(analytics.eventBreakdown).toHaveLength(2);
  });

  it('TriggerAdminLumenForUserUseCase delegates to IGenerateLumenRecommendationUseCase', async () => {
    const executeMock = jest.fn().mockResolvedValue({
      generated: true,
      recommendationId: 'rec-99',
      reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.GENERATED,
    });
    const generateUseCase = {
      execute: executeMock,
    } as unknown as jest.Mocked<IGenerateLumenRecommendationUseCase>;

    const useCase = new TriggerAdminLumenForUserUseCase(generateUseCase);
    const response = await useCase.execute('user-42');

    expect(executeMock).toHaveBeenCalledWith({ userId: 'user-42' });
    expect(response).toEqual({
      triggered: true,
      reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.GENERATED,
      recommendationId: 'rec-99',
    });
  });
});
