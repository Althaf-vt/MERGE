import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SUPPORT_POLICY } from '../../../domain/constants/support.constants';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';

export type SupportRoutingProgressDocument = SupportRoutingProgressSchemaClass & Document;

@Schema({ timestamps: { createdAt: false, updatedAt: true }, collection: 'support_routing_progress' })
export class SupportRoutingProgressSchemaClass {
  @Prop({ type: String, enum: SupportRoutingPoolKey, required: true, unique: true })
  poolKey: SupportRoutingPoolKey;

  @Prop({
    type: {
      effectivePriorityScore: { type: Number, required: true },
      slaBreached: { type: Boolean, required: true },
      resolutionDueAt: { type: Date, default: null },
      createdAt: { type: Date, required: true },
      ticketId: { type: String, required: true },
    },
    default: null,
    _id: false,
  })
  position: SupportRoutingPosition | null;

  @Prop({ type: Number, required: true, default: SUPPORT_POLICY.INITIAL_VERSION })
  version: number;

  updatedAt: Date;
}

export const SupportRoutingProgressSchema = SchemaFactory.createForClass(SupportRoutingProgressSchemaClass);
