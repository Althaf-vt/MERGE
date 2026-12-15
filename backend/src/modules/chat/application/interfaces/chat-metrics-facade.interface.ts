export const CHAT_METRICS_FACADE = 'CHAT_METRICS_FACADE';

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

export interface IChatMetricsFacade {
  getDashboardMetrics(range?: FacadeChatDateRangeDto): Promise<FacadeChatDashboardMetricsDto>;
}
