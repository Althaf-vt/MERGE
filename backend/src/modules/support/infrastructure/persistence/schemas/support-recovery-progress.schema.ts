import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SupportRecoveryCursors } from '../../../domain/interfaces/support-recovery-progress.interface';
import { SUPPORT_RECOVERY_PROGRESS_COLLECTION } from '../constants/support-recovery-progress-persistence.constant';

export type SupportRecoveryProgressDocument = SupportRecoveryProgressSchemaClass & Document;

const DATED_CURSOR_SCHEMA = {
  type: {
    sortAt: { type: Date, required: true },
    ticketId: { type: String, required: true },
  },
  default: null,
  _id: false,
};

@Schema({ timestamps: { createdAt: false, updatedAt: true }, collection: SUPPORT_RECOVERY_PROGRESS_COLLECTION })
export class SupportRecoveryProgressSchemaClass {
  @Prop({ type: String, required: true, unique: true })
  leaseKey: string;

  @Prop({ type: String, default: null })
  ownerToken: string | null;

  @Prop({ type: Date, default: null })
  leaseExpiresAt: Date | null;

  @Prop({
    type: {
      classification: DATED_CURSOR_SCHEMA,
      firstResponseSla: DATED_CURSOR_SCHEMA,
      resolutionSla: DATED_CURSOR_SCHEMA,
      aging: { type: String, default: null },
      storedOccurrences: { type: String, default: null },
      legacyAlertConditions: { type: String, default: null },
      pendingDeliveries: { type: String, default: null },
    },
    required: true,
    _id: false,
  })
  cursors: SupportRecoveryCursors;

  updatedAt: Date;
}

export const SupportRecoveryProgressSchema = SchemaFactory.createForClass(SupportRecoveryProgressSchemaClass);
