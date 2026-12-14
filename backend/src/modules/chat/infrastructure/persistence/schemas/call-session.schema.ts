import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { CallEndReason, CallStatus, CallType } from '../../../domain/enums/chat.enums';
import { CHAT_PERSISTENCE_COLLECTIONS } from '../constants/chat-persistence.constant';

export type CallSessionDocument = CallSessionSchemaClass & Document;

@Schema({ timestamps: true, collection: CHAT_PERSISTENCE_COLLECTIONS.CALL_SESSIONS })
export class CallSessionSchemaClass {
  @Prop({ type: String, required: true, trim: true })
  callId: string;

  @Prop({ type: String, required: true, trim: true })
  conversationId: string;

  @Prop({ type: String, required: true, trim: true })
  callerId: string;

  @Prop({ type: String, required: true, trim: true })
  calleeId: string;

  @Prop({ type: String, enum: CallType, required: true })
  callType: CallType;

  @Prop({ type: String, enum: CallStatus, required: true, default: CallStatus.RINGING })
  status: CallStatus;

  @Prop({ type: Date, default: null })
  startedAt: Date | null;

  @Prop({ type: Date, default: null })
  endedAt: Date | null;

  @Prop({ type: Number, required: true, default: 0, min: 0 })
  durationSeconds: number;

  @Prop({ type: String, enum: CallEndReason, default: null })
  endReason: CallEndReason | null;

  createdAt: Date;
  updatedAt: Date;
}

export const CallSessionSchema = SchemaFactory.createForClass(CallSessionSchemaClass);

CallSessionSchema.index({ callId: 1 }, { unique: true });
CallSessionSchema.index({ conversationId: 1, createdAt: -1 });
CallSessionSchema.index({ callerId: 1, calleeId: 1, createdAt: -1 });
CallSessionSchema.index({ conversationId: 1, status: 1 });
CallSessionSchema.index({ callerId: 1, status: 1 });
CallSessionSchema.index({ calleeId: 1, status: 1 });
