import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ChatInboxTab, ConversationStatus, MessageDeliveryStatus } from '../../../domain/enums/chat.enums';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import {
  ChatConversationPage,
  ChatConversationPageQuery,
  ConversationParticipantSettings,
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
            requestInitiatorId: null,
            requestRecipientId: null,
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
            participantSettings: this._defaultParticipantSettings(pair),
          },
        },
        { upsert: true, returnDocument: 'after' },
      )
      .exec();

    return ChatConversationPersistenceMapper.toDomain(doc);
  }

  async findOrCreateMessageRequest(
    pair: ParticipantPairVO,
    initiatorId: string,
    recipientId: string,
  ): Promise<ChatConversation> {
    const doc = await this._model
      .findOneAndUpdate(
        { participantKey: pair.participantKey },
        {
          $setOnInsert: {
            participantIds: pair.participantIds,
            participantKey: pair.participantKey,
            status: ConversationStatus.REQUEST,
            requestInitiatorId: initiatorId,
            requestRecipientId: recipientId,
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
            participantSettings: this._defaultParticipantSettings(pair),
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
    const filter = this._buildInboxFilter(query.userId, query.tab ?? ChatInboxTab.ACTIVE);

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

  async acceptMessageRequest(
    conversationId: string,
    recipientId: string,
    now = new Date(),
  ): Promise<ChatConversation | null> {
    if (!Types.ObjectId.isValid(conversationId)) return null;

    const doc = await this._model
      .findOneAndUpdate(
        {
          _id: conversationId,
          status: ConversationStatus.REQUEST,
          requestRecipientId: recipientId,
        },
        { $set: { status: ConversationStatus.ACTIVE, updatedAt: now } },
        { returnDocument: 'after' },
      )
      .exec();

    return doc ? ChatConversationPersistenceMapper.toDomain(doc) : null;
  }

  async declineMessageRequest(
    conversationId: string,
    recipientId: string,
    now = new Date(),
  ): Promise<ChatConversation | null> {
    if (!Types.ObjectId.isValid(conversationId)) return null;

    const doc = await this._model
      .findOneAndUpdate(
        {
          _id: conversationId,
          status: ConversationStatus.REQUEST,
          requestRecipientId: recipientId,
        },
        {
          $set: {
            status: ConversationStatus.DECLINED,
            'unreadCounts.$[elem].count': 0,
            updatedAt: now,
          },
        },
        {
          arrayFilters: [{ 'elem.userId': recipientId }],
          returnDocument: 'after',
        },
      )
      .exec();

    return doc ? ChatConversationPersistenceMapper.toDomain(doc) : null;
  }

  async declinePendingRequestBetween(pair: ParticipantPairVO, now = new Date()): Promise<ChatConversation | null> {
    const doc = await this._model
      .findOneAndUpdate(
        {
          participantKey: pair.participantKey,
          status: ConversationStatus.REQUEST,
        },
        {
          $set: {
            status: ConversationStatus.DECLINED,
            'unreadCounts.$[].count': 0,
            updatedAt: now,
          },
        },
        { returnDocument: 'after' },
      )
      .exec();

    return doc ? ChatConversationPersistenceMapper.toDomain(doc) : null;
  }

  async setParticipantHidden(
    conversationId: string,
    userId: string,
    isHidden: boolean,
    now = new Date(),
  ): Promise<ChatConversation | null> {
    return this._updateParticipantSettingFlag(
      conversationId,
      userId,
      { 'participantSettings.$.isHidden': isHidden, 'participantSettings.$.hiddenAt': isHidden ? now : null },
      { userId, isMuted: false, isHidden, mutedAt: null, hiddenAt: isHidden ? now : null },
      now,
    );
  }

  async setParticipantMuted(
    conversationId: string,
    userId: string,
    isMuted: boolean,
    now = new Date(),
  ): Promise<ChatConversation | null> {
    return this._updateParticipantSettingFlag(
      conversationId,
      userId,
      { 'participantSettings.$.isMuted': isMuted, 'participantSettings.$.mutedAt': isMuted ? now : null },
      { userId, isMuted, isHidden: false, mutedAt: isMuted ? now : null, hiddenAt: null },
      now,
    );
  }

  private async _updateParticipantSettingFlag(
    conversationId: string,
    userId: string,
    setFields: Record<string, unknown>,
    fallbackEntry: ConversationParticipantSettings,
    now: Date,
  ): Promise<ChatConversation | null> {
    if (!Types.ObjectId.isValid(conversationId)) return null;

    const updated = await this._model
      .findOneAndUpdate(
        { _id: conversationId, participantIds: userId, 'participantSettings.userId': userId },
        { $set: { ...setFields, updatedAt: now } },
        { returnDocument: 'after' },
      )
      .exec();

    if (updated) {
      return ChatConversationPersistenceMapper.toDomain(updated);
    }

    const pushed = await this._model
      .findOneAndUpdate(
        { _id: conversationId, participantIds: userId, 'participantSettings.userId': { $ne: userId } },
        { $push: { participantSettings: fallbackEntry }, $set: { updatedAt: now } },
        { returnDocument: 'after' },
      )
      .exec();

    return pushed ? ChatConversationPersistenceMapper.toDomain(pushed) : null;
  }

  private _buildInboxFilter(userId: string, tab: ChatInboxTab): Record<string, unknown> {
    if (tab === ChatInboxTab.REQUESTS) {
      return {
        participantIds: userId,
        status: ConversationStatus.REQUEST,
        requestRecipientId: userId,
        participantSettings: { $not: { $elemMatch: { userId, isHidden: true } } },
      };
    }

    if (tab === ChatInboxTab.HIDDEN) {
      return {
        participantIds: userId,
        status: { $in: [ConversationStatus.ACTIVE, ConversationStatus.REQUEST] },
        participantSettings: { $elemMatch: { userId, isHidden: true } },
      };
    }

    return {
      participantIds: userId,
      status: ConversationStatus.ACTIVE,
      participantSettings: { $not: { $elemMatch: { userId, isHidden: true } } },
    };
  }

  private _defaultParticipantSettings(pair: ParticipantPairVO): ConversationParticipantSettings[] {
    return pair.participantIds.map((userId) => ({
      userId,
      isMuted: false,
      isHidden: false,
      mutedAt: null,
      hiddenAt: null,
    }));
  }
}
