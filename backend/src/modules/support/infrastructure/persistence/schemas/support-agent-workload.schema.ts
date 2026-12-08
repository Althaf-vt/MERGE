import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type SupportAgentWorkloadDocument = SupportAgentWorkloadSchemaClass & Document;

@Schema({ timestamps: { createdAt: false, updatedAt: true }, collection: 'support_agent_workloads' })
export class SupportAgentWorkloadSchemaClass {
  @Prop({ type: String, required: true, unique: true })
  adminId: string;

  @Prop({ type: Number, required: true, default: 0, min: 0 })
  activeCount: number;

  updatedAt: Date;
}

export const SupportAgentWorkloadSchema = SchemaFactory.createForClass(SupportAgentWorkloadSchemaClass);
