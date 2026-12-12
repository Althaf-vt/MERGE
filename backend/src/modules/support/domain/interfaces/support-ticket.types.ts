import {
  ClassificationStatus,
  SubmissionChannel,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../enums/support.enums';
import { TicketAssignmentSnapshot } from './ticket-assignment.types';

export interface SupportTicketSlaFlags {
  firstResponseBreachedAt: Date | null;
  resolutionBreachedAt: Date | null;
  agedAt: Date | null;
}

export interface SupportTicketSlaBreachChanges {
  readonly firstResponseBreached: boolean;
  readonly resolutionBreached: boolean;
}

export interface SupportTicketSla {
  firstResponseDueAt: Date;
  resolutionDueAt: Date;
  firstRespondedAt: Date | null;
  slaBreached: boolean;
  slaFlags: SupportTicketSlaFlags;
}

export interface SupportTicketClassification {
  status: ClassificationStatus;
  topic: SupportTopic | null;
  category: TicketCategory | null;
  routingPool: SupportRoutingPoolKey | null;
  confidence: number | null;
  safetyScore: number | null;
  urgentScore: number | null;
  severityScore: number | null;
  hintCategory: TicketCategory | null;
  triagedByAdminId: string | null;
  triagedAt: Date | null;
}

export interface SupportTicketRelatedEntityRef {
  entityType: string;
  entityId: string;
}

export interface SlaWindowConfig {
  firstResponseMinutes: number;
  resolutionMinutes: number;
}

export type SlaWindowsByPriority = Readonly<Record<TicketPriority, Readonly<SlaWindowConfig>>>;

export interface SupportTicketProps {
  id?: string;
  ticketCode: string;
  userId: string | null;
  requesterEmail: string;
  submissionChannel: SubmissionChannel;
  idempotencyKey: string;
  parentTicketId: string | null;
  relatedEntityRef: SupportTicketRelatedEntityRef | null;
  subject: string;
  description: string;
  status: TicketStatus;
  assignment: TicketAssignmentSnapshot;
  classification: SupportTicketClassification;
  priority: TicketPriority;
  effectivePriorityScore: number;
  isEscalated: boolean;
  sla: SupportTicketSla;
  resolutionSummary: string | null;
  messageCount: number;
  lastMessageAt: Date;
  resolvedAt: Date | null;
  reopenedAt: Date | null;
  closedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SupportTicketSnapshot {
  id?: string;
  ticketCode: string;
  userId: string | null;
  requesterEmail: string;
  submissionChannel: SubmissionChannel;
  idempotencyKey: string;
  parentTicketId: string | null;
  relatedEntityRef: SupportTicketRelatedEntityRef | null;
  subject: string;
  description: string;
  status: TicketStatus;
  assignment: TicketAssignmentSnapshot;
  classification: SupportTicketClassification;
  priority: TicketPriority;
  effectivePriorityScore: number;
  isEscalated: boolean;
  sla: SupportTicketSla;
  resolutionSummary: string | null;
  messageCount: number;
  lastMessageAt: Date;
  resolvedAt: Date | null;
  reopenedAt: Date | null;
  closedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateSupportTicketParams {
  ticketCode: string;
  userId: string | null;
  requesterEmail: string;
  submissionChannel: SubmissionChannel;
  idempotencyKey: string;
  subject: string;
  description: string;
  hintCategory?: TicketCategory | null;
  parentTicketId?: string | null;
  relatedEntityRef?: SupportTicketRelatedEntityRef | null;
  initialPriority?: TicketPriority;
  slaWindow?: SlaWindowConfig;
  now?: Date;
}

export interface ApplyClassificationParams {
  topic: SupportTopic;
  priority: TicketPriority;
  slaWindow: SlaWindowConfig;
  confidence: number | null;
  safetyScore: number | null;
  urgentScore: number | null;
  severityScore: number | null;
  confirmedByAdminId?: string | null;
  now?: Date;
}

export interface ResolveTicketParams {
  resolutionSummary: string;
  now?: Date;
}

export interface ConfirmManualTriageParams {
  topic: SupportTopic;
  priority: TicketPriority;
  slaWindow: SlaWindowConfig;
  triagedByAdminId: string;
  now?: Date;
}
