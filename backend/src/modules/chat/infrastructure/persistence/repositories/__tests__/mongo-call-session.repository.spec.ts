import { Model, Types } from 'mongoose';
import { CallSession } from '../../../../domain/entities/call-session.entity';
import { CallEndReason, CallStatus, CallType } from '../../../../domain/enums/chat.enums';
import { CallSessionDocument } from '../../schemas/call-session.schema';
import { MongoCallSessionRepository } from '../mongo-call-session.repository';

interface MockExecQuery<T> {
  exec: jest.Mock<Promise<T>, []>;
}

interface MockSortableExecQuery<T> {
  sort: jest.Mock<MockExecQuery<T>, [Record<string, 1 | -1>]>;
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

  it('creates a call session and finds by callId or returns null', async () => {
    const savedDoc = createDoc();
    const saveMock = jest.fn<Promise<CallSessionDocument>, []>().mockResolvedValue(savedDoc);
    const findOneExec = jest
      .fn<Promise<CallSessionDocument | null>, []>()
      .mockResolvedValueOnce(savedDoc)
      .mockResolvedValueOnce(null);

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

    const missing = await repo.findByCallId('MRG-CALL-MISSING');
    expect(missing).toBeNull();
  });

  it('finds active call by conversation or participants with deterministic sort', async () => {
    const activeDoc = createDoc({ status: CallStatus.ACTIVE });
    const execMock = jest.fn<Promise<CallSessionDocument | null>, []>().mockResolvedValue(activeDoc);
    const sortMock = jest.fn<MockExecQuery<CallSessionDocument | null>, [Record<string, 1 | -1>]>().mockReturnValue({
      exec: execMock,
    });
    const findOneMock = jest
      .fn<MockSortableExecQuery<CallSessionDocument | null>, [Record<string, unknown>]>()
      .mockReturnValue({ sort: sortMock });

    const modelStub = {
      findOne: findOneMock,
    } as unknown as Model<CallSessionDocument>;

    const repo = new MongoCallSessionRepository(modelStub);
    const active = await repo.findActiveByConversationOrUsers('conv-1', 'user-a', 'user-b');

    expect(active?.status).toBe(CallStatus.ACTIVE);
    expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
  });

  it('saves CallSession atomically with expected status guard and verifies interaction via exists', async () => {
    const startedAt = new Date('2026-12-14T11:30:05.000Z');
    const endedAt = new Date('2026-12-14T11:31:05.000Z');
    const endedDoc = createDoc({
      status: CallStatus.ENDED,
      startedAt,
      endedAt,
      durationSeconds: 60,
      endReason: CallEndReason.COMPLETED,
    });

    const findOneAndUpdateExec = jest
      .fn<Promise<CallSessionDocument | null>, []>()
      .mockResolvedValueOnce(endedDoc)
      .mockResolvedValueOnce(null);
    const findOneAndUpdateMock = jest
      .fn<
        MockExecQuery<CallSessionDocument | null>,
        [Record<string, unknown>, Record<string, unknown>, Record<string, unknown>]
      >()
      .mockReturnValue({ exec: findOneAndUpdateExec });
    const existsExec = jest
      .fn<Promise<{ _id: Types.ObjectId } | null>, []>()
      .mockResolvedValueOnce({ _id: new Types.ObjectId() })
      .mockResolvedValueOnce(null);

    const modelStub = {
      findOneAndUpdate: findOneAndUpdateMock,
      exists: jest.fn().mockReturnValue({ exec: existsExec }),
    } as unknown as Model<CallSessionDocument>;

    const repo = new MongoCallSessionRepository(modelStub);
    const entity = CallSession.reconstitute({
      id: endedDoc._id.toString(),
      callId: 'MRG-CALL-201',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.AUDIO,
      status: CallStatus.ACTIVE,
      startedAt,
      endedAt: null,
      durationSeconds: 0,
      endReason: null,
      createdAt: now,
      updatedAt: now,
    });
    entity.end('user-a', endedAt);

    const updated = await repo.saveWithExpectedStatus(entity, [CallStatus.ACTIVE]);
    expect(updated?.status).toBe(CallStatus.ENDED);
    expect(updated?.durationSeconds).toBe(60);

    const [filterArg, updateArg, optionsArg] = findOneAndUpdateMock.mock.calls[0];
    expect(filterArg).toEqual({ callId: 'MRG-CALL-201', status: { $in: [CallStatus.ACTIVE] } });
    expect(updateArg).toEqual({
      $set: {
        status: CallStatus.ENDED,
        startedAt,
        endedAt,
        durationSeconds: 60,
        endReason: CallEndReason.COMPLETED,
      },
    });
    expect(optionsArg).toEqual({ returnDocument: 'after' });

    const conflict = await repo.saveWithExpectedStatus(entity, [CallStatus.RINGING]);
    expect(conflict).toBeNull();

    expect(await repo.hasInteractionBetweenUsers('user-a', 'user-b', 'MRG-CALL-201')).toBe(true);
    expect(await repo.hasInteractionBetweenUsers('user-a', 'user-c', 'MRG-CALL-201')).toBe(false);
  });
});
