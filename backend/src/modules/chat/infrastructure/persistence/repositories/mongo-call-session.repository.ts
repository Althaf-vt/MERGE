import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, UpdateQuery } from 'mongoose';
import { CallSession } from '../../../domain/entities/call-session.entity';
import { CallStatus } from '../../../domain/enums/chat.enums';
import {
  CallSessionDashboardSnapshot,
  ICallInteractionQueryRepository,
  ICallSessionRepository,
} from '../../../domain/interfaces/call-session-repository.interface';
import { CallSessionPersistenceMapper } from '../mappers/call-session-persistence.mapper';
import { CallSessionDocument, CallSessionSchemaClass } from '../schemas/call-session.schema';

@Injectable()
export class MongoCallSessionRepository implements ICallSessionRepository, ICallInteractionQueryRepository {
  constructor(
    @InjectModel(CallSessionSchemaClass.name)
    private readonly _model: Model<CallSessionDocument>,
  ) {}

  async create(session: CallSession): Promise<CallSession> {
    const persistenceData = CallSessionPersistenceMapper.toPersistence(session);
    const created = new this._model(persistenceData);
    const saved = await created.save();
    return CallSessionPersistenceMapper.toDomain(saved);
  }

  async findByCallId(callId: string): Promise<CallSession | null> {
    const doc = await this._model.findOne({ callId }).exec();
    return doc ? CallSessionPersistenceMapper.toDomain(doc) : null;
  }

  async findActiveByConversationOrUsers(
    conversationId: string,
    callerId: string,
    calleeId: string,
  ): Promise<CallSession | null> {
    const doc = await this._model
      .findOne({
        status: { $in: [CallStatus.RINGING, CallStatus.ACTIVE] },
        $or: [
          { conversationId },
          { callerId: { $in: [callerId, calleeId] } },
          { calleeId: { $in: [callerId, calleeId] } },
        ],
      })
      .sort({ createdAt: -1 })
      .exec();

    return doc ? CallSessionPersistenceMapper.toDomain(doc) : null;
  }

  async saveWithExpectedStatus(
    session: CallSession,
    expectedStatuses: readonly CallStatus[],
  ): Promise<CallSession | null> {
    const persistenceData = CallSessionPersistenceMapper.toPersistence(session);
    const update: UpdateQuery<CallSessionDocument> = {
      $set: {
        status: persistenceData.status,
        startedAt: persistenceData.startedAt,
        endedAt: persistenceData.endedAt,
        durationSeconds: persistenceData.durationSeconds,
        endReason: persistenceData.endReason,
      },
    };

    const doc = await this._model
      .findOneAndUpdate({ callId: persistenceData.callId, status: { $in: [...expectedStatuses] } }, update, {
        returnDocument: 'after',
      })
      .exec();

    return doc ? CallSessionPersistenceMapper.toDomain(doc) : null;
  }

  async hasInteractionBetweenUsers(userAId: string, userBId: string, callId: string): Promise<boolean> {
    const found = await this._model
      .exists({
        callId,
        $or: [
          { callerId: userAId, calleeId: userBId },
          { callerId: userBId, calleeId: userAId },
        ],
      })
      .exec();

    return found !== null;
  }

  async getDashboardCounts(startDate: Date, endDate: Date): Promise<CallSessionDashboardSnapshot> {
    const [totalCallSessions, callsInRange] = await Promise.all([
      this._model.countDocuments({}).exec(),
      this._model.countDocuments({ createdAt: { $gte: startDate, $lte: endDate } }).exec(),
    ]);

    return {
      totalCallSessions,
      callsInRange,
    };
  }
}
