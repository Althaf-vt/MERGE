import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, UpdateQuery } from 'mongoose';
import { CallSession } from '../../../domain/entities/call-session.entity';
import { CallStatus } from '../../../domain/enums/chat.enums';
import { ICallSessionRepository } from '../../../domain/interfaces/call-session-repository.interface';
import { CallSessionStatusTransition } from '../../../domain/interfaces/call-session.types';
import { CallSessionPersistenceMapper } from '../mappers/call-session-persistence.mapper';
import { CallSessionDocument, CallSessionSchemaClass } from '../schemas/call-session.schema';

@Injectable()
export class MongoCallSessionRepository implements ICallSessionRepository {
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
      .exec();

    return doc ? CallSessionPersistenceMapper.toDomain(doc) : null;
  }

  async transitionStatusAtomically(
    callId: string,
    transition: CallSessionStatusTransition,
  ): Promise<CallSession | null> {
    const setFields: Record<string, unknown> = {
      status: transition.nextStatus,
      updatedAt: transition.now ?? new Date(),
    };

    if (transition.startedAt !== undefined) {
      setFields.startedAt = transition.startedAt;
    }
    if (transition.endedAt !== undefined) {
      setFields.endedAt = transition.endedAt;
    }
    if (transition.durationSeconds !== undefined) {
      setFields.durationSeconds = Math.max(0, Math.floor(transition.durationSeconds));
    }
    if (transition.endReason !== undefined) {
      setFields.endReason = transition.endReason;
    }

    const update: UpdateQuery<CallSessionDocument> = { $set: setFields };
    const doc = await this._model
      .findOneAndUpdate({ callId, status: { $in: [...transition.expectedStatuses] } }, update, { new: true })
      .exec();

    return doc ? CallSessionPersistenceMapper.toDomain(doc) : null;
  }

  async hasInteractionBetweenUsers(userAId: string, userBId: string, callId: string): Promise<boolean> {
    const count = await this._model
      .countDocuments({
        callId,
        $or: [
          { callerId: userAId, calleeId: userBId },
          { callerId: userBId, calleeId: userAId },
        ],
      })
      .exec();

    return count > 0;
  }
}
