import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import {
  ClassificationStatus,
  SubmissionChannel,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketAssignmentMethod,
  TicketAssignmentStatus,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import {
  SupportTicketClassification,
  SupportTicketRelatedEntityRef,
  SupportTicketSla,
} from '../../../domain/interfaces/support-ticket.types';
import { TicketAssignmentSnapshot } from '../../../domain/interfaces/ticket-assignment.types';
import {
  SUPPORT_ROUND_ROBIN_QUEUE_INDEX,
  SUPPORT_ROUTING_QUEUE_SORT,
  SUPPORT_UNASSIGNED_ROUTING_FILTER,
} from '../constants/support-ticket-routing.constant';
import {
  SUPPORT_ALERT_RECOVERY_FILTER,
  SUPPORT_ALERT_RECOVERY_INDEX,
  SUPPORT_ALERT_RECOVERY_INDEX_KEYS,
  SUPPORT_CLASSIFICATION_RECOVERY_INDEX,
  SUPPORT_CLASSIFICATION_RECOVERY_INDEX_KEYS,
} from '../constants/support-ticket-recovery.constant';
import {
  SUPPORT_AGING_CURSOR_INDEX,
  SUPPORT_AGING_CURSOR_INDEX_KEYS,
  SUPPORT_AGING_PENDING_FILTER,
  SUPPORT_FIRST_RESPONSE_DUE_SORT,
  SUPPORT_FIRST_RESPONSE_PENDING_FILTER,
  SUPPORT_FIRST_RESPONSE_SLA_INDEX,
  SUPPORT_RESOLUTION_DUE_SORT,
  SUPPORT_RESOLUTION_PENDING_FILTER,
  SUPPORT_RESOLUTION_SLA_INDEX,
} from '../constants/support-ticket-sla.constant';

export type SupportTicketDocument = SupportTicketSchemaClass & Document;

@Schema({ timestamps: true, collection: 'support_tickets' })
export class SupportTicketSchemaClass {
  @Prop({ type: String, required: true, unique: true, trim: true })
  ticketCode: string;

  @Prop({ type: String, default: null, index: true })
  userId: string | null;

  @Prop({ type: String, required: true, lowercase: true, trim: true })
  requesterEmail: string;

  @Prop({ type: String, enum: SubmissionChannel, required: true })
  submissionChannel: SubmissionChannel;

  @Prop({ type: String, required: true, unique: true, trim: true })
  idempotencyKey: string;

  @Prop({ type: String, default: null })
  parentTicketId: string | null;

  @Prop({ type: Object, default: null })
  relatedEntityRef: SupportTicketRelatedEntityRef | null;

  @Prop({ type: String, required: true, trim: true })
  subject: string;

  @Prop({ type: String, required: true })
  description: string;

  @Prop({ type: String, enum: TicketStatus, required: true, default: TicketStatus.OPEN })
  status: TicketStatus;

  @Prop({
    type: {
      status: { type: String, enum: TicketAssignmentStatus, required: true },
      assignedTo: { type: String, default: null },
      assignedAt: { type: Date, default: null },
      assignmentMethod: { type: String, enum: [...Object.values(TicketAssignmentMethod), null], default: null },
      assignedBy: { type: String, default: null },
      capacityOverridden: { type: Boolean, required: true, default: false },
    },
    required: true,
    _id: false,
  })
  assignment: TicketAssignmentSnapshot;

  @Prop({
    type: {
      status: { type: String, enum: ClassificationStatus, required: true },
      topic: { type: String, enum: [...Object.values(SupportTopic), null], default: null },
      category: { type: String, enum: [...Object.values(TicketCategory), null], default: null },
      routingPool: { type: String, enum: [...Object.values(SupportRoutingPoolKey), null], default: null },
      confidence: { type: Number, default: null },
      safetyScore: { type: Number, default: null },
      urgentScore: { type: Number, default: null },
      severityScore: { type: Number, default: null },
      hintCategory: { type: String, enum: [...Object.values(TicketCategory), null], default: null },
      triagedByAdminId: { type: String, default: null },
      triagedAt: { type: Date, default: null },
    },
    required: true,
    _id: false,
  })
  classification: SupportTicketClassification;

  @Prop({ type: String, enum: TicketPriority, required: true })
  priority: TicketPriority;

  @Prop({ type: Number, required: true })
  effectivePriorityScore: number;

  @Prop({ type: Boolean, required: true, default: false })
  isEscalated: boolean;

  @Prop({ type: Object, required: true })
  sla: SupportTicketSla;

  @Prop({ type: String, default: null })
  resolutionSummary: string | null;

  @Prop({ type: Number, required: true, default: 1 })
  messageCount: number;

  @Prop({ type: Date, required: true })
  lastMessageAt: Date;

  @Prop({ type: Date, default: null })
  resolvedAt: Date | null;

  @Prop({ type: Date, default: null })
  reopenedAt: Date | null;

  @Prop({ type: Date, default: null })
  closedAt: Date | null;

  @Prop({ type: Number, required: true, default: 1 })
  version: number;

  createdAt: Date;
  updatedAt: Date;
}

export const SupportTicketSchema = SchemaFactory.createForClass(SupportTicketSchemaClass);

SupportTicketSchema.index({ userId: 1, status: 1 });
SupportTicketSchema.index({ userId: 1, updatedAt: -1, _id: -1 });
SupportTicketSchema.index({ requesterEmail: 1, status: 1 });
SupportTicketSchema.index({ createdAt: 1 });
SupportTicketSchema.index(
  { 'classification.routingPool': 1, ...SUPPORT_ROUTING_QUEUE_SORT },
  { name: SUPPORT_ROUND_ROBIN_QUEUE_INDEX, partialFilterExpression: SUPPORT_UNASSIGNED_ROUTING_FILTER },
);
SupportTicketSchema.index({ 'assignment.assignedTo': 1, status: 1, updatedAt: -1 });
SupportTicketSchema.index(SUPPORT_CLASSIFICATION_RECOVERY_INDEX_KEYS, { name: SUPPORT_CLASSIFICATION_RECOVERY_INDEX });
SupportTicketSchema.index({ status: 1, lastMessageAt: 1 });
SupportTicketSchema.index({ status: 1, resolvedAt: 1 });
SupportTicketSchema.index(SUPPORT_FIRST_RESPONSE_DUE_SORT, {
  name: SUPPORT_FIRST_RESPONSE_SLA_INDEX,
  partialFilterExpression: SUPPORT_FIRST_RESPONSE_PENDING_FILTER,
});
SupportTicketSchema.index(SUPPORT_RESOLUTION_DUE_SORT, {
  name: SUPPORT_RESOLUTION_SLA_INDEX,
  partialFilterExpression: SUPPORT_RESOLUTION_PENDING_FILTER,
});
SupportTicketSchema.index(SUPPORT_AGING_CURSOR_INDEX_KEYS, {
  name: SUPPORT_AGING_CURSOR_INDEX,
  partialFilterExpression: SUPPORT_AGING_PENDING_FILTER,
});
SupportTicketSchema.index(SUPPORT_ALERT_RECOVERY_INDEX_KEYS, {
  name: SUPPORT_ALERT_RECOVERY_INDEX,
  partialFilterExpression: SUPPORT_ALERT_RECOVERY_FILTER,
});
