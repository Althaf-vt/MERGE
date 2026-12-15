import {
  CallSessionDashboardSnapshot,
  ICallSessionRepository,
} from '../../../domain/interfaces/call-session-repository.interface';
import {
  ChatConversationDashboardSnapshot,
  IChatConversationRepository,
} from '../../../domain/interfaces/chat-conversation-repository.interface';
import { IChatMessageRepository } from '../../../domain/interfaces/chat-message-repository.interface';
import { GetChatDashboardMetricsUseCase } from '../get-chat-dashboard-metrics.use-case';

describe('GetChatDashboardMetricsUseCase', () => {
  it('aggregates conversation, message, and call session metrics in range', async () => {
    const range = {
      startDate: new Date('2026-12-01T00:00:00.000Z'),
      endDate: new Date('2026-12-15T23:59:59.999Z'),
    };

    const getConversationCountsMock = jest.fn<Promise<ChatConversationDashboardSnapshot>, []>().mockResolvedValue({
      activeConversations: 70,
      pendingMessageRequests: 8,
    });
    const countMessagesMock = jest.fn<Promise<number>, [Date, Date]>().mockResolvedValue(512);
    const getCallCountsMock = jest.fn<Promise<CallSessionDashboardSnapshot>, [Date, Date]>().mockResolvedValue({
      totalCallSessions: 40,
      callsInRange: 12,
    });

    const mockConversationRepo: Pick<IChatConversationRepository, 'getDashboardCounts'> = {
      getDashboardCounts: getConversationCountsMock,
    };
    const mockMessageRepo: Pick<IChatMessageRepository, 'countMessagesInRange'> = {
      countMessagesInRange: countMessagesMock,
    };
    const mockCallRepo: Pick<ICallSessionRepository, 'getDashboardCounts'> = {
      getDashboardCounts: getCallCountsMock,
    };

    const useCase = new GetChatDashboardMetricsUseCase(
      mockConversationRepo as IChatConversationRepository,
      mockMessageRepo as IChatMessageRepository,
      mockCallRepo as ICallSessionRepository,
    );

    const result = await useCase.execute(range);

    expect(result).toEqual({
      activeConversations: 70,
      pendingMessageRequests: 8,
      messagesInRange: 512,
      totalCallSessions: 40,
      callsInRange: 12,
    });
    expect(countMessagesMock).toHaveBeenCalledWith(range.startDate, range.endDate);
    expect(getCallCountsMock).toHaveBeenCalledWith(range.startDate, range.endDate);
  });
});
