import {
  ReportChatCallContextDto,
  ReportChatContextCallDto,
  ReportChatContextConversationDto,
} from '../dtos/chat-report-context.dto';

export class ChatReportContextMapper {
  public static toDto(
    conversation: ReportChatContextConversationDto | null,
    call: ReportChatContextCallDto | null,
  ): ReportChatCallContextDto | null {
    if (!conversation && !call) {
      return null;
    }

    return { conversation, call };
  }
}
