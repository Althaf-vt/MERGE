import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes } from 'mongoose';
import { KNOWLEDGE_CHAT_PRINCIPAL_TYPES } from '../../domain/constants/knowledge-chat-thread.constant';
import { KnowledgeChatThreadMessage } from '../../domain/interfaces/knowledge-chat-thread.types';
import { KNOWLEDGE_CHAT_THREAD_COLLECTION } from '../constants/knowledge-chat-thread-persistence.constant';

@Schema({ timestamps: true, collection: KNOWLEDGE_CHAT_THREAD_COLLECTION })
export class KnowledgeChatThreadSchemaClass {
  @Prop({
    type: String,
    enum: Object.values(KNOWLEDGE_CHAT_PRINCIPAL_TYPES),
    required: true,
  })
  principalType!: string;

  @Prop({ type: String, required: true })
  principalId!: string;

  @Prop({ type: String, required: true })
  scopeHash!: string;

  @Prop({ type: String, required: true })
  title!: string;

  @Prop({ type: String, required: true, default: '' })
  lastMessagePreview!: string;

  @Prop({ type: Number, required: true, default: 0 })
  messageCount!: number;

  @Prop({ type: [SchemaTypes.Mixed], default: [] })
  messages!: KnowledgeChatThreadMessage[];

  @Prop({ type: Date, required: true })
  lastActivityAt!: Date;

  @Prop({ type: Date, required: true })
  expiresAt!: Date;

  createdAt!: Date;

  updatedAt!: Date;
}

export const KnowledgeChatThreadSchema = SchemaFactory.createForClass(KnowledgeChatThreadSchemaClass);

KnowledgeChatThreadSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
KnowledgeChatThreadSchema.index({ principalType: 1, principalId: 1, scopeHash: 1, lastActivityAt: -1 });
