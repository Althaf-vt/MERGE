import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CallSession } from '../../domain/entities/call-session.entity';
import { CallCallerSummaryDto, CallSessionResponseDto, IceServerDto } from '../dtos/chat-call.dto';
import { ReportChatContextCallDto } from '../dtos/chat-report-context.dto';
import {
  CallAcceptedPayload,
  CallEndedPayload,
  CallIncomingPayload,
  CallRingingPayload,
} from '../interfaces/call-realtime-notifier.interface';

export class CallSessionDtoMapper {
  public static toResponseDto(session: CallSession): CallSessionResponseDto {
    if (!session.id) {
      throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, CHAT_ERROR_MESSAGES.CALL_ID_MISSING_FOR_DTO);
    }

    return {
      id: session.id,
      callId: session.callId,
      conversationId: session.conversationId,
      callerId: session.callerId,
      calleeId: session.calleeId,
      callType: session.callType,
      status: session.status,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationSeconds: session.durationSeconds,
      endReason: session.endReason,
      createdAt: session.createdAt,
    };
  }

  public static toResponseDtoList(sessions: readonly CallSession[]): CallSessionResponseDto[] {
    return sessions.map((session) => CallSessionDtoMapper.toResponseDto(session));
  }

  public static toRingingPayload(session: CallSession, iceServers: IceServerDto[]): CallRingingPayload {
    return {
      callId: session.callId,
      conversationId: session.conversationId,
      calleeId: session.calleeId,
      callType: session.callType,
      iceServers,
    };
  }

  public static toIncomingPayload(session: CallSession, callerSummary: CallCallerSummaryDto): CallIncomingPayload {
    return {
      callId: session.callId,
      conversationId: session.conversationId,
      callType: session.callType,
      callerSummary,
    };
  }

  public static toAcceptedPayload(
    session: CallSession,
    iceServers: IceServerDto[],
    fallbackStartedAt: Date,
  ): CallAcceptedPayload {
    return {
      callId: session.callId,
      conversationId: session.conversationId,
      iceServers,
      startedAt: session.startedAt ?? fallbackStartedAt,
    };
  }

  public static toEndedPayload(session: CallSession): CallEndedPayload {
    if (!session.endReason || !session.endedAt) {
      throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, CHAT_ERROR_MESSAGES.CALL_ENDED_STATE_MISSING);
    }

    return {
      callId: session.callId,
      conversationId: session.conversationId,
      reason: session.endReason,
      durationSeconds: session.durationSeconds,
      endedAt: session.endedAt,
    };
  }

  public static toReportContextCallDto(session: CallSession): ReportChatContextCallDto {
    return {
      callId: session.callId,
      conversationId: session.conversationId,
      callerId: session.callerId,
      calleeId: session.calleeId,
      callType: session.callType,
      status: session.status,
      durationSeconds: session.durationSeconds,
      endReason: session.endReason,
      createdAt: session.createdAt,
    };
  }
}
