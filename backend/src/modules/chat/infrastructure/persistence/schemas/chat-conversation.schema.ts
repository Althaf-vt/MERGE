import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { ConversationStatus, MessageDeliveryStatus, MessageType } from '../../../domain/enums/chat.enums';
import {
  ConversationParticipantSettings,
  ConversationUnreadEntry,
} from '../../../domain/interfaces/chat-conversation.types';

export type ChatConversationDocument = ChatConversationSchemaClass & Document;

@Schema({ timestamps: true, collection: 'chat_conversations' })
export class ChatConversationSchemaClass {
  @Prop({ type: [String], required: true, index: true })
  participantIds: string[];

  @Prop({ type: String, required: true, unique: true })
  participantKey: string;

  @Prop({ type: String, enum: ConversationStatus, required: true, default: ConversationStatus.ACTIVE, index: true })
  status: ConversationStatus;

  @Prop({ type: String, default: null, index: true })
  requestInitiatorId: string | null;

  @Prop({ type: String, default: null, index: true })
  requestRecipientId: string | null;

  @Prop({ type: String, default: null })
  lastMessageId: string | null;

  @Prop({ type: String, default: null })
  lastMessagePreview: string | null;

  @Prop({ type: String, enum: MessageType, default: null })
  lastMessageType: MessageType | null;

  @Prop({ type: String, default: null })
  lastMessageSenderId: string | null;

  @Prop({ type: String, enum: MessageDeliveryStatus, default: null })
  lastMessageDeliveryStatus: MessageDeliveryStatus | null;

  @Prop({ type: Date, default: null })
  lastMessageAt: Date | null;

  @Prop({
    type: [
      {
        userId: { type: String, required: true },
        count: { type: Number, required: true, default: 0 },
      },
    ],
    default: [],
    _id: false,
  })
  unreadCounts: ConversationUnreadEntry[];

  @Prop({
    type: [
      {
        userId: { type: String, required: true },
        isMuted: { type: Boolean, required: true, default: false },
        isHidden: { type: Boolean, required: true, default: false },
        mutedAt: { type: Date, default: null },
        hiddenAt: { type: Date, default: null },
      },
    ],
    default: [],
    _id: false,
  })
  participantSettings: ConversationParticipantSettings[];

  createdAt: Date;
  updatedAt: Date;
}

export const ChatConversationSchema = SchemaFactory.createForClass(ChatConversationSchemaClass);

ChatConversationSchema.index({ participantIds: 1, status: 1, lastMessageAt: -1, updatedAt: -1 });
ChatConversationSchema.index({ requestRecipientId: 1, status: 1, lastMessageAt: -1, updatedAt: -1 });
ChatConversationSchema.index({ 'participantSettings.userId': 1, 'participantSettings.isHidden': 1, status: 1 });
