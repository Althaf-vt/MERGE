import {
  ClassificationStatus,
  SubmissionChannel,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  AdminSupportQueueView,
} from '../enums/support.enums';
import { TicketAssignmentSnapshot } from './ticket-assignment.types';

export interface SupportTicketPageQuery {
  page: number;
  limit: number;
}

export interface SupportUserTicketPageQuery extends SupportTicketPageQuery {
  userId: string;
}

export interface SupportAdminTicketPageQuery extends SupportTicketPageQuery {
  view: AdminSupportQueueView;
  adminId: string | null;
  canReviewSafety: boolean;
  canTriage: boolean;
  slaDueBefore: Date;
}

export type SupportAdminQueueCountQuery = Omit<SupportAdminTicketPageQuery, 'page' | 'limit' | 'view'>;

export type AdminSupportQueueViewCounts = Partial<Record<AdminSupportQueueView, number>>;

export interface SupportTicketPage<Ticket> {
  readonly items: Ticket[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface SupportTicketOperationalMetricsQuery {
  from: Date;
  to: Date;
  asOf: Date;
}

export interface SupportTicketResponseTimeMetric {
  readonly priority: TicketPriority;
  readonly category: TicketCategory | null;
  readonly firstResponseCount: number;
  readonly averageFirstResponseTimeMs: number | null;
  readonly resolutionCount: number;
  readonly averageResolutionTimeMs: number | null;
}

export interface SupportAdminActiveWorkloadMetric {
  readonly adminId: string;
  readonly activeCount: number;
}

export interface SupportTicketOperationalMetrics {
  readonly totalTicketCount: number;
  readonly responseTimesByPriorityAndCategory: SupportTicketResponseTimeMetric[];
  readonly slaBreachCount: number;
  readonly activeEscalationCount: number;
  readonly unassignedBacklogCount: number;
  readonly oldestWaitingTicketAgeMs: number | null;
  readonly activeWorkloadByAdmin: SupportAdminActiveWorkloadMetric[];
  readonly classificationPendingCount: number;
  readonly manualTriageCount: number;
  readonly humanOverrideCount: number;
  readonly reopenedTicketCount: number;
}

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
  id?: string;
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
