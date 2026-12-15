import { Inject, Injectable } from '@nestjs/common';
import {
  FacadeChatDashboardMetricsDto,
  FacadeChatDateRangeDto,
  IChatMetricsFacade,
} from '../interfaces/chat-metrics-facade.interface';
import {
  GET_CHAT_DASHBOARD_METRICS_USE_CASE,
  IGetChatDashboardMetricsUseCase,
} from '../interfaces/get-chat-dashboard-metrics.use-case.interface';

@Injectable()
export class ChatMetricsFacade implements IChatMetricsFacade {
  constructor(
    @Inject(GET_CHAT_DASHBOARD_METRICS_USE_CASE)
    private readonly _getChatDashboardMetricsUseCase: IGetChatDashboardMetricsUseCase,
  ) {}

  getDashboardMetrics(range?: FacadeChatDateRangeDto): Promise<FacadeChatDashboardMetricsDto> {
    return this._getChatDashboardMetricsUseCase.execute(range);
  }
}
