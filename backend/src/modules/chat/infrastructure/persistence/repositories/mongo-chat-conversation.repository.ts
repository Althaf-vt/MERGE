import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ConversationStatus, MessageDeliveryStatus } from '../../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import {
  ChatConversationPage,
  ChatConversationPageQuery,
  RecordConversationMessageParams,
} from '../../../domain/interfaces/chat-conversation.types';
import { ParticipantPairVO } from '../../../domain/value-objects/participant-pair.vo';
import { ChatConversationPersistenceMapper } from '../mappers/chat-conversation-persistence.mapper';
import { UnreadSumAggregationRow } from '../interfaces/chat-persistence.types';
import { ChatConversationDocument, ChatConversationSchemaClass } from '../schemas/chat-conversation.schema';

@Injectable()
export class MongoChatConversationRepository implements IChatConversationRepository {
  constructor(
    @InjectModel(ChatConversationSchemaClass.name)
    private readonly _model: Model<ChatConversationDocument>,
  ) {}

  async findById(id: string): Promise<ChatConversation | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    const doc = await this._model.findById(id).exec();
    return doc ? ChatConversationPersistenceMapper.toDomain(doc) : null;
  }

  async findByParticipantPair(pair: ParticipantPairVO): Promise<ChatConversation | null> {
    const doc = await this._model.findOne({ participantKey: pair.participantKey }).exec();
    return doc ? ChatConversationPersistenceMapper.toDomain(doc) : null;
  }

  async findOrCreateDirect(pair: ParticipantPairVO): Promise<ChatConversation> {
    const doc = await this._model
      .findOneAndUpdate(
        { participantKey: pair.participantKey },
        {
          $setOnInsert: {
            participantIds: pair.participantIds,
            participantKey: pair.participantKey,
            status: ConversationStatus.ACTIVE,
            lastMessageId: null,
            lastMessagePreview: null,
            lastMessageType: null,
            lastMessageSenderId: null,
            lastMessageDeliveryStatus: null,
            lastMessageAt: null,
            unreadCounts: [
              { userId: pair.participantIds[0], count: 0 },
              { userId: pair.participantIds[1], count: 0 },
            ],
          },
        },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();

    return ChatConversationPersistenceMapper.toDomain(doc);
  }

  async findUserConversationsPaginated(
    query: ChatConversationPageQuery,
  ): Promise<ChatConversationPage<ChatConversation>> {
    const skip = (query.page - 1) * query.limit;
    const filter = { participantIds: query.userId, status: ConversationStatus.ACTIVE };

    const [docs, total] = await Promise.all([
      this._model.find(filter).sort({ lastMessageAt: -1, updatedAt: -1 }).skip(skip).limit(query.limit).exec(),
      this._model.countDocuments(filter).exec(),
    ]);

    return {
      items: ChatConversationPersistenceMapper.toDomainList(docs),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async recordLatestMessageAndIncrementUnread(
    conversationId: string,
    params: RecordConversationMessageParams,
  ): Promise<ChatConversation | null> {
    if (!Types.ObjectId.isValid(conversationId)) return null;

    const doc = await this._model
      .findOneAndUpdate(
        { _id: conversationId },
        {
          $set: {
            lastMessageId: params.messageId,
            lastMessagePreview: params.previewText,
            lastMessageType: params.messageType,
            lastMessageSenderId: params.senderId,
            lastMessageDeliveryStatus: params.deliveryStatus,
            lastMessageAt: params.sentAt,
          },
          $inc: { 'unreadCounts.$[elem].count': 1 },
        },
        {
          arrayFilters: [{ 'elem.userId': params.recipientId }],
          returnDocument: 'after',
        },
      )
      .exec();

    return doc ? ChatConversationPersistenceMapper.toDomain(doc) : null;
  }

  async markLastMessageStatusIfMatches(
    conversationId: string,
    messageId: string,
    status: MessageDeliveryStatus,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(conversationId)) return;

    await this._model
      .updateOne(
        {
          _id: conversationId,
          lastMessageId: messageId,
          lastMessageDeliveryStatus: { $ne: MessageDeliveryStatus.READ },
        },
        { $set: { lastMessageDeliveryStatus: status } },
      )
      .exec();
  }

  async resetUnreadCount(conversationId: string, userId: string, markLatestRead = true): Promise<void> {
    if (!Types.ObjectId.isValid(conversationId)) return;

    await this._model
      .updateOne(
        { _id: conversationId },
        { $set: { 'unreadCounts.$[elem].count': 0 } },
        { arrayFilters: [{ 'elem.userId': userId }] },
      )
      .exec();

    if (markLatestRead) {
      await this._model
        .updateOne(
          {
            _id: conversationId,
            lastMessageSenderId: { $nin: [userId, null] },
            lastMessageDeliveryStatus: { $ne: MessageDeliveryStatus.READ },
          },
          { $set: { lastMessageDeliveryStatus: MessageDeliveryStatus.READ } },
        )
        .exec();
    }
  }

  async sumUnreadCountsForUser(userId: string): Promise<number> {
    const rows = await this._model
      .aggregate<UnreadSumAggregationRow>([
        { $match: { participantIds: userId, status: ConversationStatus.ACTIVE } },
        { $unwind: '$unreadCounts' },
        { $match: { 'unreadCounts.userId': userId } },
        { $group: { _id: null, total: { $sum: '$unreadCounts.count' } } },
      ])
      .exec();

    return rows[0]?.total ?? 0;
  }
}
