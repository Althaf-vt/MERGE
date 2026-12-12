import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { SupportSupervisorAlertCondition } from '../../../domain/enums/support-supervisor-alert.enum';
import {
  SUPPORT_SUPERVISOR_ALERT_COLLECTION,
  SUPPORT_SUPERVISOR_ALERT_DELIVERY_INDEX,
  SUPPORT_SUPERVISOR_ALERT_DELIVERY_INDEX_KEYS,
  SUPPORT_SUPERVISOR_ALERT_PENDING_INDEX,
  SUPPORT_SUPERVISOR_ALERT_PENDING_INDEX_KEYS,
  SUPPORT_SUPERVISOR_ALERT_TICKET_PENDING_INDEX,
  SUPPORT_SUPERVISOR_ALERT_TICKET_PENDING_INDEX_KEYS,
  SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED,
} from '../constants/support-supervisor-alert-persistence.constant';

export type SupportSupervisorAlertDocument = SupportSupervisorAlertSchemaClass & Document;

@Schema({ collection: SUPPORT_SUPERVISOR_ALERT_COLLECTION })
export class SupportSupervisorAlertSchemaClass {
  @Prop({ type: String, required: true })
  ticketId: string;

  @Prop({ type: String, enum: SupportSupervisorAlertCondition, required: true })
  condition: SupportSupervisorAlertCondition;

  @Prop({ type: String, required: true })
  episodeKey: string;

  @Prop({ type: String, required: true })
  recipientAdminId: string;

  @Prop({ type: Date, default: null })
  acknowledgedAt: Date | null;

  @Prop({ type: String, default: null })
  claimToken: string | null;

  @Prop({ type: Date, default: null })
  claimExpiresAt: Date | null;
}

export const SupportSupervisorAlertSchema = SchemaFactory.createForClass(SupportSupervisorAlertSchemaClass);

SupportSupervisorAlertSchema.index(SUPPORT_SUPERVISOR_ALERT_DELIVERY_INDEX_KEYS, {
  name: SUPPORT_SUPERVISOR_ALERT_DELIVERY_INDEX,
  unique: true,
});
SupportSupervisorAlertSchema.index(SUPPORT_SUPERVISOR_ALERT_PENDING_INDEX_KEYS, {
  name: SUPPORT_SUPERVISOR_ALERT_PENDING_INDEX,
  partialFilterExpression: SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED,
});
SupportSupervisorAlertSchema.index(SUPPORT_SUPERVISOR_ALERT_TICKET_PENDING_INDEX_KEYS, {
  name: SUPPORT_SUPERVISOR_ALERT_TICKET_PENDING_INDEX,
  partialFilterExpression: SUPPORT_SUPERVISOR_ALERT_UNACKNOWLEDGED,
});
