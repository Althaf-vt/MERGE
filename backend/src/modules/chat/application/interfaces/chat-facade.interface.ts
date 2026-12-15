import { ReportChatCallContextDto } from '../dtos/chat-report-context.dto';

export const CHAT_FACADE = 'CHAT_FACADE';

export interface FacadeChatDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeChatDashboardMetricsDto {
  readonly activeConversations: number;
  readonly pendingMessageRequests: number;
  readonly messagesInRange: number;
  readonly totalCallSessions: number;
  readonly callsInRange: number;
}

export interface IChatFacade {
  ensureActiveConversation(userAId: string, userBId: string): Promise<string>;
  hasChatInteraction(userAId: string, userBId: string, conversationId?: string): Promise<boolean>;
  hasCallInteraction(userAId: string, userBId: string, callId: string): Promise<boolean>;
  getReportContext(conversationId?: string, callId?: string): Promise<ReportChatCallContextDto | null>;
  getDashboardMetrics(range?: FacadeChatDateRangeDto): Promise<FacadeChatDashboardMetricsDto>;
}
