import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CallSession } from '../../../domain/entities/call-session.entity';
import { CallStatus, CallType } from '../../../domain/enums/chat.enums';
import { CallSessionDtoMapper } from '../call-session-dto.mapper';

describe('CallSessionDtoMapper', () => {
  const now = new Date('2026-12-14T12:00:00.000Z');

  it('maps a persisted CallSession to CallSessionResponseDto and list', () => {
    const session = CallSession.reconstitute({
      id: 'mongo-id-1',
      callId: 'MRG-CALL-1',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.VIDEO,
      status: CallStatus.RINGING,
      startedAt: null,
      endedAt: null,
      durationSeconds: 0,
      endReason: null,
      createdAt: now,
      updatedAt: now,
    });

    const dto = CallSessionDtoMapper.toResponseDto(session);
    expect(dto.id).toBe('mongo-id-1');
    expect(dto.callId).toBe('MRG-CALL-1');
    expect(dto.callType).toBe(CallType.VIDEO);
    expect(dto.status).toBe(CallStatus.RINGING);

    const list = CallSessionDtoMapper.toResponseDtoList([session]);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('mongo-id-1');
  });

  it('throws DomainException when mapping an unpersisted CallSession without id', () => {
    const unpersisted = CallSession.create({
      callId: 'MRG-CALL-2',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.AUDIO,
      now,
    });

    expect(() => CallSessionDtoMapper.toResponseDto(unpersisted)).toThrow(DomainException);
  });
});
