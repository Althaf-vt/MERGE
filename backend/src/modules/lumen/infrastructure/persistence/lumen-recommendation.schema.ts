import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { LumenRecommendationStatus } from '../../domain/enums/lumen.enums';

export type LumenRecommendationDocument = LumenRecommendationSchemaClass & Document;

@Schema({ collection: 'lumen_recommendations', timestamps: true })
export class LumenRecommendationSchemaClass {
  @Prop({ required: true, unique: true })
  recommendationCode: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  candidateId: Types.ObjectId;

  @Prop({ required: true })
  matchScore: number;

  @Prop({ required: true })
  assessment: string;

  @Prop({ type: [String], default: [] })
  compatibilityHighlights: string[];

  @Prop({ type: [String], default: [] })
  selectionReasons: string[];

  @Prop({ type: [String], default: [] })
  alignmentAreas: string[];

  @Prop({ type: String, default: null })
  initialDraftMessage: string | null;

  @Prop({ default: false })
  aiFallbackUsed: boolean;

  @Prop({ required: true })
  modelUsed: string;

  @Prop({ type: String, enum: LumenRecommendationStatus, default: LumenRecommendationStatus.PENDING })
  status: LumenRecommendationStatus;

  @Prop({ type: String, default: null })
  finalSentMessage: string | null;

  @Prop({ default: false })
  draftEdited: boolean;

  @Prop({ type: MongooseSchema.Types.ObjectId, default: null })
  resultingConnectionId: Types.ObjectId | null;

  @Prop({ default: false })
  isInstantMatch: boolean;

  @Prop({ type: Date, default: null })
  actedAt: Date | null;

  @Prop({ type: Date, required: true })
  expiresAt: Date;

  @Prop({ required: true })
  scheduledForLocalDate: string;

  @Prop({ required: true })
  scheduledUtcHour: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const LumenRecommendationSchema = SchemaFactory.createForClass(LumenRecommendationSchemaClass);

LumenRecommendationSchema.index({ userId: 1, status: 1, createdAt: -1 });
LumenRecommendationSchema.index({ userId: 1, candidateId: 1 }, { unique: true });
LumenRecommendationSchema.index({ status: 1, expiresAt: 1 });

