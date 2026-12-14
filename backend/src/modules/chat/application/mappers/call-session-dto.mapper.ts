import { CallSession } from '../../domain/entities/call-session.entity';
import { CallSessionResponseDto } from '../dtos/chat-call.dto';

export class CallSessionDtoMapper {
  public static toResponseDto(session: CallSession): CallSessionResponseDto {
    return {
      id: session.id ?? '',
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
}
