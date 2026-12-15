import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { LumenActivityEventType } from '../../domain/enums/lumen.enums';
import { LumenActivityMetadata } from '../../domain/interfaces/lumen-activity-log.types';

export type LumenActivityLogDocument = LumenActivityLogSchemaClass & Document;

@Schema({ collection: 'lumen_activity_logs', timestamps: { createdAt: true, updatedAt: false } })
export class LumenActivityLogSchemaClass {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null })
  candidateId: Types.ObjectId | null;

  @Prop({ type: String, enum: LumenActivityEventType, required: true })
  eventType: LumenActivityEventType;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  metadata: LumenActivityMetadata;

  createdAt?: Date;
}

export const LumenActivityLogSchema = SchemaFactory.createForClass(LumenActivityLogSchemaClass);

LumenActivityLogSchema.index({ userId: 1, createdAt: -1 });
LumenActivityLogSchema.index({ eventType: 1, createdAt: -1 });

