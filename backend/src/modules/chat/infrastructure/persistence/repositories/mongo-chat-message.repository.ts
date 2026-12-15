import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { MessageDeliveryStatus, MessageType } from '../../../domain/enums/chat.enums';
import { IChatMessageRepository } from '../../../domain/interfaces/chat-message-repository.interface';
import {
  ChatMessagePage,
  ChatMessagePageQuery,
  MarkConversationReadResult,
  MarkMessagesDeliveredResult,
} from '../../../domain/interfaces/chat-message.types';
import { ChatMessagePersistenceMapper } from '../mappers/chat-message-persistence.mapper';
import { ChatMessageDocument, ChatMessageSchemaClass } from '../schemas/chat-message.schema';

@Injectable()
export class MongoChatMessageRepository implements IChatMessageRepository {
  constructor(
    @InjectModel(ChatMessageSchemaClass.name)
    private readonly _model: Model<ChatMessageDocument>,
  ) {}

  async create(message: ChatMessage): Promise<ChatMessage> {
    const persistenceData = ChatMessagePersistenceMapper.toPersistence(message);
    const created = new this._model(persistenceData);
    const saved = await created.save();
    return ChatMessagePersistenceMapper.toDomain(saved);
  }

  async findById(id: string): Promise<ChatMessage | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await this._model.findById(id).exec();
    return doc ? ChatMessagePersistenceMapper.toDomain(doc) : null;
  }

  async findByClientMessageId(
    conversationId: string,
    senderId: string,
    clientMessageId: string,
  ): Promise<ChatMessage | null> {
    const doc = await this._model.findOne({ conversationId, senderId, clientMessageId }).exec();
    return doc ? ChatMessagePersistenceMapper.toDomain(doc) : null;
  }

  async findPaginatedByConversation(query: ChatMessagePageQuery): Promise<ChatMessagePage<ChatMessage>> {
    const skip = (query.page - 1) * query.limit;
    const filter = { conversationId: query.conversationId };

    const [docs, total] = await Promise.all([
      this._model.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).exec(),
      this._model.countDocuments(filter).exec(),
    ]);

    return {
      items: ChatMessagePersistenceMapper.toDomainList(docs),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async markDeliveredByIds(
    recipientId: string,
    messageIds: string[],
    deliveredAt = new Date(),
  ): Promise<MarkMessagesDeliveredResult> {
    const validIds = messageIds.filter((id) => Types.ObjectId.isValid(id));
    if (!validIds.length) {
      return { updatedCount: 0, messageIds: [] };
    }

    return this._markPendingFilterDelivered(
      { _id: { $in: validIds }, recipientId, deliveryStatus: MessageDeliveryStatus.SENT },
      deliveredAt,
    );
  }

  async markAllPendingAsDeliveredForRecipient(
    recipientId: string,
    deliveredAt = new Date(),
  ): Promise<MarkMessagesDeliveredResult> {
    return this._markPendingFilterDelivered({ recipientId, deliveryStatus: MessageDeliveryStatus.SENT }, deliveredAt);
  }

  private async _markPendingFilterDelivered(
    filter: Record<string, unknown>,
    deliveredAt: Date,
  ): Promise<MarkMessagesDeliveredResult> {
    const pendingDocs = await this._model.find(filter, { _id: 1 }).lean().exec();
    const targetIds = pendingDocs.map((doc) => doc._id.toString());
    if (!targetIds.length) {
      return { updatedCount: 0, messageIds: [] };
    }

    const result = await this._model
      .updateMany(
        { _id: { $in: targetIds }, deliveryStatus: MessageDeliveryStatus.SENT },
        { $set: { deliveryStatus: MessageDeliveryStatus.DELIVERED, deliveredAt } },
      )
      .exec();

    return { updatedCount: result.modifiedCount, messageIds: targetIds };
  }

  async markConversationMessagesRead(
    conversationId: string,
    recipientId: string,
    readAt = new Date(),
  ): Promise<MarkConversationReadResult> {
    const unreadDocs = await this._model
      .find(
        {
          conversationId,
          recipientId,
          deliveryStatus: { $in: [MessageDeliveryStatus.SENT, MessageDeliveryStatus.DELIVERED] },
        },
        { _id: 1 },
      )
      .lean()
      .exec();

    const targetIds = unreadDocs.map((doc) => doc._id.toString());
    if (!targetIds.length) {
      return { updatedCount: 0, messageIds: [], readAt };
    }

    const [readResult] = await Promise.all([
      this._model
        .updateMany(
          {
            _id: { $in: targetIds },
            deliveryStatus: { $in: [MessageDeliveryStatus.SENT, MessageDeliveryStatus.DELIVERED] },
          },
          { $set: { deliveryStatus: MessageDeliveryStatus.READ, readAt } },
        )
        .exec(),
      this._model.updateMany({ _id: { $in: targetIds }, deliveredAt: null }, { $set: { deliveredAt: readAt } }).exec(),
    ]);

    return { updatedCount: readResult.modifiedCount, messageIds: targetIds, readAt };
  }

  async consumeViewOnceAtomically(
    messageId: string,
    recipientId: string,
    consumedAt = new Date(),
  ): Promise<ChatMessage | null> {
    if (!Types.ObjectId.isValid(messageId)) return null;

    const doc = await this._model
      .findOneAndUpdate(
        {
          _id: messageId,
          recipientId,
          type: MessageType.VIEW_ONCE_IMAGE,
          viewOnceConsumedAt: null,
        },
        {
          $set: {
            viewOnceConsumedAt: consumedAt,
            viewOnceConsumedBy: recipientId,
            updatedAt: consumedAt,
          },
        },
        { returnDocument: 'after' },
      )
      .exec();

    return doc ? ChatMessagePersistenceMapper.toDomain(doc) : null;
  }

  async countMessagesInRange(startDate: Date, endDate: Date): Promise<number> {
    return this._model.countDocuments({ createdAt: { $gte: startDate, $lte: endDate } }).exec();
  }
}
