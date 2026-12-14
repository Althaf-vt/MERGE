import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { MessageDeliveryStatus, MessageType } from '../../../domain/enums/chat.enums';

export type ChatMessageDocument = ChatMessageSchemaClass & Document;

@Schema({ timestamps: true, collection: 'chat_messages' })
export class ChatMessageSchemaClass {
  @Prop({ type: String, required: true, index: true })
  conversationId: string;

  @Prop({ type: String, required: true, index: true })
  senderId: string;

  @Prop({ type: String, required: true, index: true })
  recipientId: string;

  @Prop({ type: String, enum: MessageType, required: true, default: MessageType.TEXT })
  type: MessageType;

  @Prop({ type: String, default: '' })
  body: string;

  @Prop({ type: String, enum: MessageDeliveryStatus, required: true, default: MessageDeliveryStatus.SENT })
  deliveryStatus: MessageDeliveryStatus;

  @Prop({ type: String, default: null })
  clientMessageId: string | null;

  @Prop({ type: String, default: null })
  mediaKey: string | null;

  @Prop({ type: String, default: null })
  mediaMimeType: string | null;

  @Prop({ type: Number, default: null })
  mediaSizeBytes: number | null;

  @Prop({ type: Boolean, required: true, default: false })
  isViewOnce: boolean;

  @Prop({ type: Date, default: null })
  viewOnceConsumedAt: Date | null;

  @Prop({ type: String, default: null })
  viewOnceConsumedBy: string | null;

  @Prop({ type: Date, default: null })
  deliveredAt: Date | null;

  @Prop({ type: Date, default: null })
  readAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export const ChatMessageSchema = SchemaFactory.createForClass(ChatMessageSchemaClass);

ChatMessageSchema.index({ conversationId: 1, createdAt: -1 });
ChatMessageSchema.index({ recipientId: 1, deliveryStatus: 1 });
ChatMessageSchema.index({ conversationId: 1, recipientId: 1, deliveryStatus: 1 });
ChatMessageSchema.index(
  { conversationId: 1, senderId: 1, clientMessageId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientMessageId: { $type: 'string' } },
  },
);
