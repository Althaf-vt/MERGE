import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SupportActivityType, SupportSenderType } from '../../../domain/enums/support.enums';
import { SupportActivityMetadata } from '../../../domain/interfaces/support-activity.types';

export type SupportTicketActivityDocument = SupportTicketActivitySchemaClass & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, collection: 'support_ticket_activities' })
export class SupportTicketActivitySchemaClass {
  @Prop({ type: String, required: true, index: true })
  ticketId: string;

  @Prop({ type: String, enum: SupportActivityType, required: true })
  activityType: SupportActivityType;

  @Prop({ type: String, enum: SupportSenderType, required: true })
  actorType: SupportSenderType;

  @Prop({ type: String, default: null })
  actorId: string | null;

  @Prop({ type: String, required: true })
  summary: string;

  @Prop({ type: Boolean, required: true, default: false })
  capacityOverridden: boolean;

  @Prop({ type: Object, default: {} })
  metadata: SupportActivityMetadata;

  createdAt: Date;
}

export const SupportTicketActivitySchema = SchemaFactory.createForClass(SupportTicketActivitySchemaClass);

SupportTicketActivitySchema.index({ ticketId: 1, createdAt: 1 });
