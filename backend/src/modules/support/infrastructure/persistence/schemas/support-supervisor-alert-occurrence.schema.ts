import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SupportSupervisorAlertCondition } from '../../../domain/enums/support-supervisor-alert.enum';
import {
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_COLLECTION,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_KEY_INDEX,
  SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_KEY_INDEX_KEYS,
} from '../constants/support-supervisor-alert-occurrence-persistence.constant';

export type SupportSupervisorAlertOccurrenceDocument = SupportSupervisorAlertOccurrenceSchemaClass & Document;

@Schema({ collection: SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_COLLECTION })
export class SupportSupervisorAlertOccurrenceSchemaClass {
  @Prop({ type: String, required: true })
  ticketId: string;

  @Prop({ type: String, enum: SupportSupervisorAlertCondition, required: true })
  condition: SupportSupervisorAlertCondition;

  @Prop({ type: String, required: true })
  episodeKey: string;

  @Prop({ type: Date, required: true })
  recordedAt: Date;
}

export const SupportSupervisorAlertOccurrenceSchema = SchemaFactory.createForClass(
  SupportSupervisorAlertOccurrenceSchemaClass,
);

SupportSupervisorAlertOccurrenceSchema.index(SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_KEY_INDEX_KEYS, {
  name: SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_KEY_INDEX,
  unique: true,
});
