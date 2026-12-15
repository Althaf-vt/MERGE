import { Inject, Injectable } from '@nestjs/common';
import { ReportChatCallContextDto } from '../dtos/chat-report-context.dto';
import {
  ENSURE_DIRECT_CONVERSATION_USE_CASE,
  IEnsureDirectConversationUseCase,
} from '../interfaces/chat-conversation.use-cases.interface';
import {
  FacadeChatDashboardMetricsDto,
  FacadeChatDateRangeDto,
  IChatFacade,
} from '../interfaces/chat-facade.interface';
import {
  GET_CHAT_DASHBOARD_METRICS_USE_CASE,
  IGetChatDashboardMetricsUseCase,
} from '../interfaces/get-chat-dashboard-metrics.use-case.interface';
import {
  GET_CHAT_REPORT_CONTEXT_USE_CASE,
  IGetChatReportContextUseCase,
  IVerifyCallInteractionUseCase,
  IVerifyChatInteractionUseCase,
  VERIFY_CALL_INTERACTION_USE_CASE,
  VERIFY_CHAT_INTERACTION_USE_CASE,
} from '../interfaces/chat-report-context.use-cases.interface';

@Injectable()
export class ChatFacade implements IChatFacade {
  constructor(
    @Inject(ENSURE_DIRECT_CONVERSATION_USE_CASE)
    private readonly _ensureDirectConversationUseCase: IEnsureDirectConversationUseCase,
    @Inject(VERIFY_CHAT_INTERACTION_USE_CASE)
    private readonly _verifyChatInteractionUseCase: IVerifyChatInteractionUseCase,
    @Inject(VERIFY_CALL_INTERACTION_USE_CASE)
    private readonly _verifyCallInteractionUseCase: IVerifyCallInteractionUseCase,
    @Inject(GET_CHAT_REPORT_CONTEXT_USE_CASE)
    private readonly _getChatReportContextUseCase: IGetChatReportContextUseCase,
    @Inject(GET_CHAT_DASHBOARD_METRICS_USE_CASE)
    private readonly _getChatDashboardMetricsUseCase: IGetChatDashboardMetricsUseCase,
  ) {}

  async ensureActiveConversation(userAId: string, userBId: string): Promise<string> {
    const preview = await this._ensureDirectConversationUseCase.execute(userAId, userBId);
    return preview.id;
  }

  hasChatInteraction(userAId: string, userBId: string, conversationId?: string): Promise<boolean> {
    return this._verifyChatInteractionUseCase.execute(userAId, userBId, conversationId);
  }

  hasCallInteraction(userAId: string, userBId: string, callId: string): Promise<boolean> {
    return this._verifyCallInteractionUseCase.execute(userAId, userBId, callId);
  }

  getReportContext(conversationId?: string, callId?: string): Promise<ReportChatCallContextDto | null> {
    return this._getChatReportContextUseCase.execute(conversationId, callId);
  }

  getDashboardMetrics(range?: FacadeChatDateRangeDto): Promise<FacadeChatDashboardMetricsDto> {
    return this._getChatDashboardMetricsUseCase.execute(range);
  }
}
