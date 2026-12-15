import { Inject, Injectable } from '@nestjs/common';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import {
  CALL_SESSION_REPOSITORY,
  ICallSessionRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import {
  CHAT_MESSAGE_REPOSITORY,
  IChatMessageRepository,
} from '../../domain/interfaces/chat-message-repository.interface';
import { FacadeChatDashboardMetricsDto, FacadeChatDateRangeDto } from '../interfaces/chat-metrics-facade.interface';
import { IGetChatDashboardMetricsUseCase } from '../interfaces/get-chat-dashboard-metrics.use-case.interface';
import { ChatMetricsDtoMapper } from '../mappers/chat-metrics-dto.mapper';

@Injectable()
export class GetChatDashboardMetricsUseCase implements IGetChatDashboardMetricsUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY)
    private readonly _conversationRepository: IChatConversationRepository,
    @Inject(CHAT_MESSAGE_REPOSITORY)
    private readonly _messageRepository: IChatMessageRepository,
    @Inject(CALL_SESSION_REPOSITORY)
    private readonly _callSessionRepository: ICallSessionRepository,
  ) {}

  async execute(range?: FacadeChatDateRangeDto): Promise<FacadeChatDashboardMetricsDto> {
    const endDate = range ? new Date(range.endDate.getTime()) : new Date();
    const startDate = range
      ? new Date(range.startDate.getTime())
      : new Date(endDate.getTime() - CHAT_POLICY.DASHBOARD_METRICS_WINDOW_DAYS * CHAT_POLICY.MS_PER_DAY);

    const [conversationCounts, messagesInRange, callCounts] = await Promise.all([
      this._conversationRepository.getDashboardCounts(),
      this._messageRepository.countMessagesInRange(startDate, endDate),
      this._callSessionRepository.getDashboardCounts(startDate, endDate),
    ]);

    return ChatMetricsDtoMapper.toFacadeDto(conversationCounts, messagesInRange, callCounts);
  }
}
