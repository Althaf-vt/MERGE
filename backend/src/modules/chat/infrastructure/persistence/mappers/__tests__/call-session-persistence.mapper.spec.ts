import { Types } from 'mongoose';
import { CallSession } from '../../../../domain/entities/call-session.entity';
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
    expect(domain.callType).toBe(CallType.VIDEO);
    expect(domain.status).toBe(CallStatus.ENDED);
    expect(domain.durationSeconds).toBe(72);
    expect(domain.endReason).toBe(CallEndReason.COMPLETED);

    const list = CallSessionPersistenceMapper.toDomainList([doc]);
    expect(list).toHaveLength(1);
    expect(list[0]).toBeInstanceOf(CallSession);

    const persistence = CallSessionPersistenceMapper.toPersistence(domain);
    expect(persistence.callId).toBe('MRG-CALL-101');
    expect(persistence.conversationId).toBe('conv-1');
    expect(persistence.durationSeconds).toBe(72);
    expect(persistence.endReason).toBe(CallEndReason.COMPLETED);
  });
});
