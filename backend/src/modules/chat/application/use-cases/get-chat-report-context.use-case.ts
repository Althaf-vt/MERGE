import { Inject, Injectable } from '@nestjs/common';
import {
  CALL_SESSION_REPOSITORY,
  ICallSessionRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ReportChatCallContextDto } from '../dtos/chat-report-context.dto';
import { IGetChatReportContextUseCase } from '../interfaces/chat-report-context.use-cases.interface';
import { CallSessionDtoMapper } from '../mappers/call-session-dto.mapper';
import { ChatConversationDtoMapper } from '../mappers/chat-conversation-dto.mapper';
import { ChatReportContextMapper } from '../mappers/chat-report-context.mapper';

@Injectable()
export class GetChatReportContextUseCase implements IGetChatReportContextUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CALL_SESSION_REPOSITORY) private readonly _callSessionRepo: ICallSessionRepository,
  ) {}

  async execute(conversationId?: string, callId?: string): Promise<ReportChatCallContextDto | null> {
    const trimmedConversationId = conversationId?.trim();
    const trimmedCallId = callId?.trim();
    if (!trimmedConversationId && !trimmedCallId) {
      return null;
    }

    const call = trimmedCallId ? await this._callSessionRepo.findByCallId(trimmedCallId) : null;
    const resolvedConversationId = trimmedConversationId || call?.conversationId;
    const conversation = resolvedConversationId ? await this._conversationRepo.findById(resolvedConversationId) : null;

    return ChatReportContextMapper.toDto(
      conversation ? ChatConversationDtoMapper.toReportContextConversationDto(conversation) : null,
      call ? CallSessionDtoMapper.toReportContextCallDto(call) : null,
    );
  }
}
