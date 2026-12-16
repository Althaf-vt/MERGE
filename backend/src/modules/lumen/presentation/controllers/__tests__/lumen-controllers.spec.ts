import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { RESPONSE_MESSAGES } from '../../../../../shared/presentation/constants/response-messages.constant';
import { AdminLumenController } from '../admin-lumen.controller';
import { LumenController } from '../lumen.controller';

describe('Lumen controllers', () => {
  it('LumenController delegates user endpoints and returns ApiResponse with RESPONSE_MESSAGES', async () => {
    const toggleMock = jest.fn().mockResolvedValue({ lumenEnabled: true, dailyMatchHours: [10] });
    const feedMock = jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
    const detailMock = jest.fn().mockResolvedValue({ recommendation: { id: 'rec-1' }, candidate: null });
    const approveMock = jest
      .fn()
      .mockResolvedValue({ recommendation: { id: 'rec-1' }, connectionId: 'c1', isMatch: true });
    const discardMock = jest.fn().mockResolvedValue({ recommendation: { id: 'rec-1' } });

    const controller = new LumenController(
      { execute: toggleMock },
      { execute: feedMock },
      { execute: detailMock },
      { execute: approveMock },
      { execute: discardMock },
    );

    const req = { user: { userId: 'user-1' } } as AuthenticatedRequest;

    const toggleRes = await controller.toggleLumen(req, { enabled: true });
    expect(toggleMock).toHaveBeenCalledWith('user-1', { enabled: true });
    expect(toggleRes.message).toBe(RESPONSE_MESSAGES.LUMEN.ENABLED);

    const feedRes = await controller.getRecommendations(req, {});
    expect(feedMock).toHaveBeenCalledWith('user-1', {});
    expect(feedRes.message).toBe(RESPONSE_MESSAGES.LUMEN.RECOMMENDATIONS_FETCHED);

    const detailRes = await controller.getRecommendationDetail(req, 'rec-1');
    expect(detailMock).toHaveBeenCalledWith('user-1', 'rec-1');
    expect(detailRes.message).toBe(RESPONSE_MESSAGES.LUMEN.RECOMMENDATION_FETCHED);

    const approveRes = await controller.approveRecommendation(req, 'rec-1', { editedMessage: 'Hey!' });
    expect(approveMock).toHaveBeenCalledWith('user-1', 'rec-1', { editedMessage: 'Hey!' });
    expect(approveRes.message).toBe(RESPONSE_MESSAGES.LUMEN.MUTUAL_MATCH);

    const discardRes = await controller.discardRecommendation(req, 'rec-1');
    expect(discardMock).toHaveBeenCalledWith('user-1', 'rec-1');
    expect(discardRes.message).toBe(RESPONSE_MESSAGES.LUMEN.DISCARDED);
  });

  it('AdminLumenController delegates admin endpoints and returns ApiResponse with RESPONSE_MESSAGES', async () => {
    const recsMock = jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
    const activityMock = jest.fn().mockResolvedValue({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
    const analyticsMock = jest.fn().mockResolvedValue({ totalRecommendations: 0, eventBreakdown: [] });
    const triggerMock = jest
      .fn()
      .mockResolvedValue({ triggered: true, reason: 'generated', recommendationId: 'rec-2' });

    const controller = new AdminLumenController(
      { execute: recsMock },
      { execute: activityMock },
      { execute: analyticsMock },
      { execute: triggerMock },
    );

    const recsRes = await controller.getRecommendations({});
    expect(recsMock).toHaveBeenCalledWith({});
    expect(recsRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.RECOMMENDATIONS_FETCHED);

    const activityRes = await controller.getActivity({});
    expect(activityMock).toHaveBeenCalledWith({});
    expect(activityRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.ACTIVITY_FETCHED);

    const analyticsRes = await controller.getAnalytics();
    expect(analyticsMock).toHaveBeenCalled();
    expect(analyticsRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.ANALYTICS_FETCHED);

    const triggerRes = await controller.triggerForUser('user-9');
    expect(triggerMock).toHaveBeenCalledWith('user-9');
    expect(triggerRes.message).toBe(RESPONSE_MESSAGES.ADMIN.LUMEN.TRIGGERED);
  });
});
