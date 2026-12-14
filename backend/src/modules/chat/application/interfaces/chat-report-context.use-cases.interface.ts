import { ReportChatCallContextDto } from '../dtos/chat-report-context.dto';

export const VERIFY_CHAT_INTERACTION_USE_CASE = 'VERIFY_CHAT_INTERACTION_USE_CASE';
export const VERIFY_CALL_INTERACTION_USE_CASE = 'VERIFY_CALL_INTERACTION_USE_CASE';
export const GET_CHAT_REPORT_CONTEXT_USE_CASE = 'GET_CHAT_REPORT_CONTEXT_USE_CASE';

export interface IVerifyChatInteractionUseCase {
  execute(userAId: string, userBId: string, conversationId?: string): Promise<boolean>;
}

export interface IVerifyCallInteractionUseCase {
  execute(userAId: string, userBId: string, callId: string): Promise<boolean>;
}

export interface IGetChatReportContextUseCase {
  execute(conversationId?: string, callId?: string): Promise<ReportChatCallContextDto | null>;
}
