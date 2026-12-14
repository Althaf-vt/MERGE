import { CallEndReason, CallStatus, CallType, ConversationStatus } from '../../domain/enums/chat.enums';

export interface ReportChatContextConversationDto {
  readonly conversationId: string;
  readonly participantIds: readonly [string, string];
  readonly status: ConversationStatus;
  readonly lastMessageAt: Date | null;
}

export interface ReportChatContextCallDto {
  readonly callId: string;
  readonly conversationId: string;
  readonly callerId: string;
  readonly calleeId: string;
  readonly callType: CallType;
  readonly status: CallStatus;
  readonly durationSeconds: number;
  readonly endReason: CallEndReason | null;
  readonly createdAt: Date;
}

export interface ReportChatCallContextDto {
  readonly conversation: ReportChatContextConversationDto | null;
  readonly call: ReportChatContextCallDto | null;
}
