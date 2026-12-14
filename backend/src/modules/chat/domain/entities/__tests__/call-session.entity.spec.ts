import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CallEndReason, CallStatus, CallType } from '../../enums/chat.enums';
import { CallSession } from '../call-session.entity';

describe('CallSession', () => {
  const createdAt = new Date('2026-12-14T10:00:00.000Z');

  it('creates a RINGING call session, resolves peer IDs, and clones Date fields', () => {
    const session = CallSession.create({
      callId: ' MRG-CALL-1 ',
      conversationId: ' conv-1 ',
      callerId: ' user-a ',
      calleeId: ' user-b ',
      callType: CallType.VIDEO,
      now: createdAt,
    });

    expect(session.callId).toBe('MRG-CALL-1');
    expect(session.conversationId).toBe('conv-1');
    expect(session.status).toBe(CallStatus.RINGING);
    expect(session.durationSeconds).toBe(0);
    expect(session.isParticipant('user-a')).toBe(true);
    expect(session.isParticipant('user-c')).toBe(false);
    expect(session.getPeerId('user-a')).toBe('user-b');
    expect(session.getPeerId('user-b')).toBe('user-a');
    expect(() => session.getPeerId('user-c')).toThrow(DomainException);

    const snapshot = session.toJSON();
    snapshot.createdAt.setFullYear(2099);
    expect(session.createdAt).toEqual(createdAt);
  });

  it('rejects invalid creation parameters, self-calls, and negative duration on reconstitute', () => {
    expect(() =>
      CallSession.create({
        callId: ' ',
        conversationId: 'conv-1',
        callerId: 'user-a',
        calleeId: 'user-b',
        callType: CallType.AUDIO,
      }),
    ).toThrow(DomainException);

    try {
      CallSession.create({
        callId: 'MRG-CALL-2',
        conversationId: 'conv-1',
        callerId: 'user-a',
        calleeId: 'user-a',
        callType: CallType.AUDIO,
      });
    } catch (error: unknown) {
      if (!(error instanceof DomainException)) {
        throw error;
      }
      expect(error.code).toBe(ErrorCode.VALIDATION_FAILED);
    }

    expect(() =>
      CallSession.reconstitute({
        callId: 'MRG-CALL-NEG',
        conversationId: 'conv-1',
        callerId: 'user-a',
        calleeId: 'user-b',
        callType: CallType.AUDIO,
        status: CallStatus.ENDED,
        startedAt: createdAt,
        endedAt: createdAt,
        durationSeconds: -5,
        endReason: CallEndReason.COMPLETED,
        createdAt,
        updatedAt: createdAt,
      }),
    ).toThrow(DomainException);
  });

  it('transitions RINGING -> ACTIVE -> ENDED with duration calculation and rejects ending a RINGING call', () => {
    const session = CallSession.create({
      callId: 'MRG-CALL-3',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.AUDIO,
      now: createdAt,
    });

    expect(() => session.end('user-a')).toThrow(DomainException);

    const acceptedAt = new Date('2026-12-14T10:00:10.000Z');
    session.accept('user-b', acceptedAt);
    expect(session.status).toBe(CallStatus.ACTIVE);
    expect(session.startedAt).toEqual(acceptedAt);

    const endedAt = new Date('2026-12-14T10:01:25.500Z');
    session.end('user-a', endedAt);
    expect(session.status).toBe(CallStatus.ENDED);
    expect(session.endedAt).toEqual(endedAt);
    expect(session.durationSeconds).toBe(75);
    expect(session.endReason).toBe(CallEndReason.COMPLETED);
  });

  it('enforces callee-only accept/decline, caller-only cancel, and signalable state guards', () => {
    const session = CallSession.create({
      callId: 'MRG-CALL-4',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.VIDEO,
      now: createdAt,
    });

    expect(() => session.accept('user-a')).toThrow(DomainException);
    expect(() => session.decline('user-a')).toThrow(DomainException);
    expect(() => session.cancel('user-b')).toThrow(DomainException);

    session.decline('user-b', new Date('2026-12-14T10:00:05.000Z'));
    expect(session.status).toBe(CallStatus.DECLINED);
    expect(session.endReason).toBe(CallEndReason.DECLINED);
    expect(() => session.assertSignalable()).toThrow(DomainException);
    expect(() => session.markMissed()).toThrow(DomainException);
  });

  it('handles caller cancel while ringing, missed timeout, and failure', () => {
    const cancelled = CallSession.create({
      callId: 'MRG-CALL-5',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.AUDIO,
      now: createdAt,
    });
    cancelled.cancel('user-a', new Date('2026-12-14T10:00:12.000Z'));
    expect(cancelled.status).toBe(CallStatus.MISSED);
    expect(cancelled.endReason).toBe(CallEndReason.CANCELLED);

    const timedOut = CallSession.create({
      callId: 'MRG-CALL-6',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.VIDEO,
      now: createdAt,
    });
    timedOut.markMissed(new Date('2026-12-14T10:00:40.000Z'));
    expect(timedOut.status).toBe(CallStatus.MISSED);
    expect(timedOut.endReason).toBe(CallEndReason.MISSED);

    const failed = CallSession.reconstitute({
      ...timedOut.toJSON(),
      status: CallStatus.ACTIVE,
      startedAt: new Date('2026-12-14T10:00:10.000Z'),
      endedAt: null,
      endReason: null,
    });
    failed.fail(new Date('2026-12-14T10:00:30.000Z'));
    expect(failed.status).toBe(CallStatus.FAILED);
    expect(failed.durationSeconds).toBe(20);
    expect(failed.endReason).toBe(CallEndReason.FAILED);
  });
});
