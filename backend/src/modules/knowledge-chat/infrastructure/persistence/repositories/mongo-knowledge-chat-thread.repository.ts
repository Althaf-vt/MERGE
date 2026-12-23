import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AppendKnowledgeChatTurnInput,
  CreateKnowledgeChatThreadInput,
  IKnowledgeChatThreadRepository,
} from '../../../domain/interfaces/knowledge-chat-thread-repository.interface';
import { KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL } from '../../../domain/constants/knowledge-chat-thread.constant';
import {
  KnowledgeChatPrincipalType,
  KnowledgeChatThread,
  KnowledgeChatThreadSummary,
} from '../../../domain/interfaces/knowledge-chat-thread.types';
import { KnowledgeChatThreadDocument } from '../interfaces/knowledge-chat-thread-persistence.types';
import { KnowledgeChatThreadSchemaClass } from '../knowledge-chat-thread.schema';
import { KnowledgeChatThreadPersistenceMapper } from '../mappers/knowledge-chat-thread-persistence.mapper';

@Injectable()
export class MongoKnowledgeChatThreadRepository implements IKnowledgeChatThreadRepository {
  constructor(
    @InjectModel(KnowledgeChatThreadSchemaClass.name)
    private readonly _model: Model<KnowledgeChatThreadDocument>,
  ) {}

  async listByPrincipal(
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
    limit: number,
  ): Promise<readonly KnowledgeChatThreadSummary[]> {
    const docs = await this._model
      .find({
        principalType,
        principalId,
        scopeHash,
        expiresAt: { $gt: new Date() },
      })
      .sort({ lastActivityAt: -1 })
      .limit(limit)
      .exec();

    return KnowledgeChatThreadPersistenceMapper.toSummaryList(docs);
  }

  async findByIdForPrincipal(
    threadId: string,
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
  ): Promise<KnowledgeChatThread | null> {
    if (!Types.ObjectId.isValid(threadId)) {
      return null;
    }

    const doc = await this._model
      .findOne({
        _id: threadId,
        principalType,
        principalId,
        scopeHash,
        expiresAt: { $gt: new Date() },
      })
      .exec();

    return doc ? KnowledgeChatThreadPersistenceMapper.toDomain(doc) : null;
  }

  async createThread(input: CreateKnowledgeChatThreadInput): Promise<KnowledgeChatThread> {
    const created = new this._model(KnowledgeChatThreadPersistenceMapper.toPersistence(input));
    const saved = await created.save();
    await this._enforceThreadCap(input.principalType, input.principalId, input.scopeHash);
    return KnowledgeChatThreadPersistenceMapper.toDomain(saved);
  }

  async appendTurn(input: AppendKnowledgeChatTurnInput): Promise<KnowledgeChatThread | null> {
    if (!Types.ObjectId.isValid(input.threadId)) {
      return null;
    }

    const updated = await this._model
      .findOneAndUpdate(
        {
          _id: input.threadId,
          principalType: input.principalType,
          principalId: input.principalId,
          scopeHash: input.scopeHash,
          expiresAt: { $gt: new Date() },
        },
        {
          $push: { messages: { $each: [...input.messages] } },
          $inc: { messageCount: input.messages.length },
          $set: {
            lastMessagePreview: input.lastMessagePreview,
            lastActivityAt: input.lastActivityAt,
            expiresAt: input.expiresAt,
          },
        },
        { returnDocument: 'after' },
      )
      .exec();

    return updated ? KnowledgeChatThreadPersistenceMapper.toDomain(updated) : null;
  }

  async renameThread(
    threadId: string,
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
    title: string,
  ): Promise<KnowledgeChatThreadSummary | null> {
    if (!Types.ObjectId.isValid(threadId)) {
      return null;
    }

    const updated = await this._model
      .findOneAndUpdate(
        {
          _id: threadId,
          principalType,
          principalId,
          scopeHash,
          expiresAt: { $gt: new Date() },
        },
        { $set: { title } },
        { returnDocument: 'after' },
      )
      .exec();

    return updated ? KnowledgeChatThreadPersistenceMapper.toSummary(updated) : null;
  }

  async deleteThread(
    threadId: string,
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
  ): Promise<boolean> {
    if (!Types.ObjectId.isValid(threadId)) {
      return false;
    }

    const result = await this._model
      .deleteOne({
        _id: threadId,
        principalType,
        principalId,
        scopeHash,
      })
      .exec();

    return (result.deletedCount ?? 0) > 0;
  }

  private async _enforceThreadCap(
    principalType: KnowledgeChatPrincipalType,
    principalId: string,
    scopeHash: string,
  ): Promise<void> {
    const excessDocs = await this._model
      .find({ principalType, principalId, scopeHash })
      .sort({ lastActivityAt: -1 })
      .skip(KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL)
      .select({ _id: 1 })
      .exec();

    if (excessDocs.length === 0) {
      return;
    }

    const excessIds = excessDocs.map((doc) => doc._id);
    await this._model.deleteMany({ _id: { $in: excessIds } }).exec();
  }
}
