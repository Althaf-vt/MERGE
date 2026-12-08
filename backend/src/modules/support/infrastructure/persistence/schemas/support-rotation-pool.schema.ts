import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';

export type SupportRotationPoolDocument = SupportRotationPoolSchemaClass & Document;

@Schema({ timestamps: { createdAt: false, updatedAt: true }, collection: 'support_rotation_pools' })
export class SupportRotationPoolSchemaClass {
  @Prop({ type: String, enum: SupportRoutingPoolKey, required: true, unique: true })
  poolKey: SupportRoutingPoolKey;

  @Prop({ type: String, default: null })
  lastAssignedAdminId: string | null;

  updatedAt: Date;
}

export const SupportRotationPoolSchema = SchemaFactory.createForClass(SupportRotationPoolSchemaClass);
