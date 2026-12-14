import { Types } from 'mongoose';
import { CallEndReason, CallStatus, CallType } from '../../../../domain/enums/chat.enums';
import { CallSessionDocument } from '../../schemas/call-session.schema';
import { CallSessionPersistenceMapper } from '../call-session-persistence.mapper';

describe('CallSessionPersistenceMapper', () => {
  it('maps CallSession between Mongoose document and domain entity', () => {
    const createdAt = new Date('2026-12-14T11:00:00.000Z');
    const startedAt = new Date('2026-12-14T11:00:08.000Z');
    const endedAt = new Date('2026-12-14T11:01:20.000Z');

    const doc = {
      _id: new Types.ObjectId(),
      callId: 'MRG-CALL-101',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.VIDEO,
      status: CallStatus.ENDED,
      startedAt,
      endedAt,
      durationSeconds: 72,
      endReason: CallEndReason.COMPLETED,
      createdAt,
      updatedAt: endedAt,
    } as unknown as CallSessionDocument;

    const domain = CallSessionPersistenceMapper.toDomain(doc);
    expect(domain.id).toBe(doc._id.toString());
    expect(domain.callId).toBe('MRG-CALL-101');
    expect(domain.conversationId).toBe('conv-1');
    expect(domain.callerId).toBe('user-a');
    expect(domain.calleeId).toBe('user-b');
    expect(domain.callType).toBe(CallType.VIDEO);
    expect(domain.status).toBe(CallStatus.ENDED);
    expect(domain.startedAt).toEqual(startedAt);
    expect(domain.endedAt).toEqual(endedAt);
    expect(domain.durationSeconds).toBe(72);
    expect(domain.endReason).toBe(CallEndReason.COMPLETED);
    expect(domain.createdAt).toEqual(createdAt);
    expect(domain.updatedAt).toEqual(endedAt);

    const persistence = CallSessionPersistenceMapper.toPersistence(domain);
    expect(persistence).toEqual({
      callId: 'MRG-CALL-101',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.VIDEO,
      status: CallStatus.ENDED,
      startedAt,
      endedAt,
      durationSeconds: 72,
      endReason: CallEndReason.COMPLETED,
    });
  });

  it('defaults nullable persistence fields when mapping a RINGING document', () => {
    const now = new Date('2026-12-14T11:05:00.000Z');
    const doc = {
      _id: new Types.ObjectId(),
      callId: 'MRG-CALL-102',
      conversationId: 'conv-2',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.AUDIO,
      status: CallStatus.RINGING,
      createdAt: now,
      updatedAt: now,
    } as unknown as CallSessionDocument;

    const domain = CallSessionPersistenceMapper.toDomain(doc);
    expect(domain.startedAt).toBeNull();
    expect(domain.endedAt).toBeNull();
    expect(domain.durationSeconds).toBe(0);
    expect(domain.endReason).toBeNull();
  });
});
