import { FacadeChatDashboardMetricsDto, FacadeChatDateRangeDto } from './chat-metrics-facade.interface';

export const GET_CHAT_DASHBOARD_METRICS_USE_CASE = 'GET_CHAT_DASHBOARD_METRICS_USE_CASE';

export interface IGetChatDashboardMetricsUseCase {
  execute(range?: FacadeChatDateRangeDto): Promise<FacadeChatDashboardMetricsDto>;
}
