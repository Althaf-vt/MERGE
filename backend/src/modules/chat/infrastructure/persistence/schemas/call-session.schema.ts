import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { CallEndReason, CallStatus, CallType } from '../../../domain/enums/chat.enums';

export type CallSessionDocument = CallSessionSchemaClass & Document;

@Schema({ timestamps: true, collection: 'call_sessions' })
export class CallSessionSchemaClass {
  @Prop({ type: String, required: true, unique: true })
  callId: string;

  @Prop({ type: String, required: true, index: true })
  conversationId: string;

  @Prop({ type: String, required: true, index: true })
  callerId: string;

  @Prop({ type: String, required: true, index: true })
  calleeId: string;

  @Prop({ type: String, enum: CallType, required: true })
  callType: CallType;

  @Prop({ type: String, enum: CallStatus, required: true, default: CallStatus.RINGING, index: true })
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
