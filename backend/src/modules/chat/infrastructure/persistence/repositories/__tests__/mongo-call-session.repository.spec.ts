import { Model, Types } from 'mongoose';
import { CallSession } from '../../../../domain/entities/call-session.entity';
import { CallEndReason, CallStatus, CallType } from '../../../../domain/enums/chat.enums';
import { CallSessionDocument } from '../../schemas/call-session.schema';
import { MongoCallSessionRepository } from '../mongo-call-session.repository';

interface MockExecQuery<T> {
  exec: jest.Mock<Promise<T>, []>;
}

describe('MongoCallSessionRepository', () => {
  const now = new Date('2026-12-14T11:30:00.000Z');

  function createDoc(overrides: Partial<CallSessionDocument> = {}): CallSessionDocument {
    return {
      _id: new Types.ObjectId(),
      callId: 'MRG-CALL-201',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.AUDIO,
      status: CallStatus.RINGING,
      startedAt: null,
      endedAt: null,
      durationSeconds: 0,
      endReason: null,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    } as unknown as CallSessionDocument;
  }

  it('creates a call session and finds it by callId', async () => {
    const savedDoc = createDoc();
    const saveMock = jest.fn<Promise<CallSessionDocument>, []>().mockResolvedValue(savedDoc);
    const findOneExec = jest.fn<Promise<CallSessionDocument | null>, []>().mockResolvedValue(savedDoc);

    const ModelStub = jest.fn().mockImplementation(() => ({
      save: saveMock,
    })) as unknown as Model<CallSessionDocument> & {
      findOne: jest.Mock<MockExecQuery<CallSessionDocument | null>, [Record<string, unknown>]>;
    };
    ModelStub.findOne = jest.fn().mockReturnValue({ exec: findOneExec });

    const repo = new MongoCallSessionRepository(ModelStub);
    const entity = CallSession.create({
      callId: 'MRG-CALL-201',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.AUDIO,
      now,
    });

    const created = await repo.create(entity);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(created.callId).toBe('MRG-CALL-201');

    const found = await repo.findByCallId('MRG-CALL-201');
    expect(found?.callId).toBe('MRG-CALL-201');
  });

  it('transitions status atomically with expected status guard and verifies interaction', async () => {
    const endedDoc = createDoc({
      status: CallStatus.ENDED,
      startedAt: new Date('2026-12-14T11:30:05.000Z'),
      endedAt: new Date('2026-12-14T11:31:05.000Z'),
      durationSeconds: 60,
      endReason: CallEndReason.COMPLETED,
    });

    const findOneAndUpdateExec = jest.fn<Promise<CallSessionDocument | null>, []>().mockResolvedValue(endedDoc);
    const findOneAndUpdateMock = jest
      .fn<
        MockExecQuery<CallSessionDocument | null>,
        [Record<string, unknown>, Record<string, unknown>, Record<string, unknown>]
      >()
      .mockReturnValue({ exec: findOneAndUpdateExec });
    const countExec = jest.fn<Promise<number>, []>().mockResolvedValue(1);

    const modelStub = {
      findOneAndUpdate: findOneAndUpdateMock,
      countDocuments: jest.fn().mockReturnValue({ exec: countExec }),
    } as unknown as Model<CallSessionDocument>;

    const repo = new MongoCallSessionRepository(modelStub);

    const updated = await repo.transitionStatusAtomically('MRG-CALL-201', {
      expectedStatuses: [CallStatus.ACTIVE],
      nextStatus: CallStatus.ENDED,
      endedAt: new Date('2026-12-14T11:31:05.000Z'),
      durationSeconds: 60,
      endReason: CallEndReason.COMPLETED,
      now,
    });

    expect(updated?.status).toBe(CallStatus.ENDED);
    expect(updated?.durationSeconds).toBe(60);
    expect(findOneAndUpdateMock).toHaveBeenCalledTimes(1);
    const [filterArg, updateArg, optionsArg] = findOneAndUpdateMock.mock.calls[0];
    expect(filterArg).toEqual({ callId: 'MRG-CALL-201', status: { $in: [CallStatus.ACTIVE] } });
    expect(updateArg).toEqual({
      $set: {
        status: CallStatus.ENDED,
        updatedAt: now,
        endedAt: new Date('2026-12-14T11:31:05.000Z'),
        durationSeconds: 60,
        endReason: CallEndReason.COMPLETED,
      },
    });
    expect(optionsArg).toEqual({ new: true });

    const hasInteraction = await repo.hasInteractionBetweenUsers('user-a', 'user-b', 'MRG-CALL-201');
    expect(hasInteraction).toBe(true);
  });
});
