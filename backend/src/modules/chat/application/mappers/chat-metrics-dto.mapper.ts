import { CallSessionDashboardSnapshot } from '../../domain/interfaces/call-session-repository.interface';
import { ChatConversationDashboardSnapshot } from '../../domain/interfaces/chat-conversation-repository.interface';
import { FacadeChatDashboardMetricsDto } from '../interfaces/chat-metrics-facade.interface';

export class ChatMetricsDtoMapper {
  public static toFacadeDto(
    conversationCounts: ChatConversationDashboardSnapshot,
    messagesInRange: number,
    callCounts: CallSessionDashboardSnapshot,
  ): FacadeChatDashboardMetricsDto {
    return {
      activeConversations: conversationCounts.activeConversations,
      pendingMessageRequests: conversationCounts.pendingMessageRequests,
      messagesInRange,
      totalCallSessions: callCounts.totalCallSessions,
      callsInRange: callCounts.callsInRange,
    };
  }
}
