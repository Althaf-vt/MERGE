import { QueryFilter, Types } from 'mongoose';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import {
  AdminSupportQueueView,
  ClassificationStatus,
  SupportRoutingPoolKey,
  TicketAssignmentStatus,
  TicketPriority,
  TicketStatus,
} from '../../../domain/enums/support.enums';
import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';
import {
  SupportAdminTicketPageQuery,
  SupportTicketOperationalMetrics,
  SupportTicketResponseTimeMetric,
  SupportTicketClassification,
  SupportTicketRelatedEntityRef,
  SupportTicketSla,
} from '../../../domain/interfaces/support-ticket.types';
import { TicketAssignmentSnapshot } from '../../../domain/interfaces/ticket-assignment.types';
import { SupportRoundRobinEligibilityVO } from '../../../domain/value-objects/support-round-robin-eligibility.vo';
import {
  SUPPORT_ROUTING_BSON_DATE_TYPE,
  SUPPORT_ROUTING_QUEUE_FIELDS,
} from '../constants/support-ticket-routing.constant';
import { SupportTicketDocument } from '../schemas/support-ticket.schema';
import { SUPPORT_SLA_MONITORING_FILTER } from '../constants/support-ticket-sla.constant';

export interface SupportTicketMetricsAggregation {
  readonly summary: Array<{
    readonly totalTicketCount: number;
    readonly slaBreachCount: number;
    readonly humanOverrideCount: number;
    readonly reopenedTicketCount: number;
  }>;
  readonly responseTimes: Array<{
    readonly _id: { readonly priority: TicketPriority; readonly category: SupportTicketResponseTimeMetric['category'] };
    readonly firstResponseCount: number;
    readonly averageFirstResponseTimeMs: number | null;
    readonly resolutionCount: number;
    readonly averageResolutionTimeMs: number | null;
  }>;
}

export interface SupportTicketOperationalSnapshotAggregation {
  readonly summary: Array<{
    readonly activeEscalationCount: number;
    readonly unassignedBacklogCount: number;
    readonly oldestWaitingTicketAgeMs: number | null;
    readonly classificationPendingCount: number;
    readonly manualTriageCount: number;
  }>;
  readonly activeWorkloadByAdmin: Array<{ readonly adminId: string; readonly activeCount: number }>;
}

export class SupportTicketPersistenceMapper {
  public static toUserTicketFilter(userId: string): QueryFilter<SupportTicketDocument> {
    return { userId };
  }

  public static toAdminQueueFilter(query: SupportAdminTicketPageQuery): QueryFilter<SupportTicketDocument> {
    const filters: QueryFilter<SupportTicketDocument>[] = [];

    switch (query.view) {
      case AdminSupportQueueView.NEEDS_MANUAL_TRIAGE:
        filters.push({ 'classification.status': ClassificationStatus.NEEDS_MANUAL_TRIAGE });
        break;
      case AdminSupportQueueView.UNASSIGNED:
        filters.push({
          'assignment.status': TicketAssignmentStatus.UNASSIGNED,
          status: TicketStatus.OPEN,
        });
        break;
      case AdminSupportQueueView.ASSIGNED_ACTIVE:
        filters.push({
          'assignment.assignedTo': query.adminId,
          status: { $in: [TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.WAITING_FOR_INTERNAL] },
        });
        break;
      case AdminSupportQueueView.WAITING_FOR_USER:
        filters.push({
          'assignment.assignedTo': query.adminId,
          status: TicketStatus.WAITING_FOR_USER,
        });
        break;
      case AdminSupportQueueView.ESCALATED_SAFETY:
        filters.push({ $or: [{ priority: TicketPriority.P0 }, { isEscalated: true }] });
        break;
      case AdminSupportQueueView.SLA_DUE_OR_BREACHED:
        filters.push({
          $and: [
            SUPPORT_SLA_MONITORING_FILTER,
            {
              $or: [
                { 'sla.slaBreached': true },
                { 'sla.firstRespondedAt': null, 'sla.firstResponseDueAt': { $lte: query.slaDueBefore } },
                { 'sla.resolutionDueAt': { $lte: query.slaDueBefore } },
              ],
            },
          ],
        });
        break;
      case AdminSupportQueueView.ALL:
        break;
    }

    if (!query.canReviewSafety) {
      filters.push({ priority: { $ne: TicketPriority.P0 }, isEscalated: { $ne: true } });
    }
    if (!query.canTriage) {
      filters.push({ 'classification.status': { $ne: ClassificationStatus.NEEDS_MANUAL_TRIAGE } });
    }

    if (filters.length === 0) return {};
    if (filters.length === 1) return filters[0];
    return { $and: filters };
  }

  public static toOperationalMetrics(
    raw: SupportTicketMetricsAggregation | undefined,
    snapshot: SupportTicketOperationalSnapshotAggregation | undefined,
  ): SupportTicketOperationalMetrics {
    const summary = raw?.summary[0];
    const snapshotSummary = snapshot?.summary[0];
    const responseTimesByPriorityAndCategory = (raw?.responseTimes ?? []).map(
      (metric): SupportTicketResponseTimeMetric => ({
        priority: metric._id.priority,
        category: metric._id.category,
        firstResponseCount: metric.firstResponseCount,
        averageFirstResponseTimeMs: metric.averageFirstResponseTimeMs,
        resolutionCount: metric.resolutionCount,
        averageResolutionTimeMs: metric.averageResolutionTimeMs,
      }),
    );

    return {
      totalTicketCount: summary?.totalTicketCount ?? 0,
      responseTimesByPriorityAndCategory,
      slaBreachCount: summary?.slaBreachCount ?? 0,
      activeEscalationCount: snapshotSummary?.activeEscalationCount ?? 0,
      unassignedBacklogCount: snapshotSummary?.unassignedBacklogCount ?? 0,
      oldestWaitingTicketAgeMs: snapshotSummary?.oldestWaitingTicketAgeMs ?? null,
      activeWorkloadByAdmin: snapshot?.activeWorkloadByAdmin ?? [],
      classificationPendingCount: snapshotSummary?.classificationPendingCount ?? 0,
      manualTriageCount: snapshotSummary?.manualTriageCount ?? 0,
      humanOverrideCount: summary?.humanOverrideCount ?? 0,
      reopenedTicketCount: summary?.reopenedTicketCount ?? 0,
    };
  }

  public static toRoundRobinCandidatesFilter(poolKey: SupportRoutingPoolKey): QueryFilter<SupportTicketDocument> {
    const { assignmentStatus, ticketStatuses, classificationStatuses, excludedPriority, triageException } =
      SupportRoundRobinEligibilityVO.forPool(poolKey).criteria;
    const readyClassification = { 'classification.status': { $in: classificationStatuses } };

    return {
      'assignment.status': assignmentStatus,
      status: { $in: ticketStatuses },
      'classification.routingPool': poolKey,
      ...(excludedPriority === undefined ? {} : { priority: { $ne: excludedPriority } }),
      ...(triageException
        ? {
            $or: [
              readyClassification,
              { priority: triageException.priority, 'classification.status': triageException.classificationStatus },
            ],
          }
        : readyClassification),
    };
  }

  public static toRoutingPosition(raw: SupportTicketDocument): SupportRoutingPosition {
    return {
      effectivePriorityScore: raw.effectivePriorityScore,
      slaBreached: raw.sla?.slaBreached ?? false,
      resolutionDueAt: raw.sla?.resolutionDueAt ? new Date(raw.sla.resolutionDueAt) : null,
      createdAt: new Date(raw.createdAt),
      ticketId: raw._id.toString(),
    };
  }

  public static toRoundRobinContinuationFilter(
    poolKey: SupportRoutingPoolKey,
    after?: SupportRoutingPosition,
  ): QueryFilter<SupportTicketDocument> {
    const baseFilter = SupportTicketPersistenceMapper.toRoundRobinCandidatesFilter(poolKey);
    if (!after) return baseFilter;

    const { EFFECTIVE_PRIORITY_SCORE, SLA_BREACHED, RESOLUTION_DUE_AT, CREATED_AT, ID } = SUPPORT_ROUTING_QUEUE_FIELDS;
    const dueAt = after.resolutionDueAt ? new Date(after.resolutionDueAt) : null;
    const createdAt = new Date(after.createdAt);
    const cursorId = Types.ObjectId.isValid(after.ticketId) ? new Types.ObjectId(after.ticketId) : after.ticketId;
    const prefix = { [EFFECTIVE_PRIORITY_SCORE]: after.effectivePriorityScore, [SLA_BREACHED]: after.slaBreached };

    const branches: QueryFilter<SupportTicketDocument>[] = [
      { [EFFECTIVE_PRIORITY_SCORE]: { $lt: after.effectivePriorityScore } },
      ...(after.slaBreached
        ? [{ [EFFECTIVE_PRIORITY_SCORE]: after.effectivePriorityScore, [SLA_BREACHED]: false }]
        : []),
      {
        ...prefix,
        [RESOLUTION_DUE_AT]: dueAt === null ? { $type: SUPPORT_ROUTING_BSON_DATE_TYPE } : { $gt: dueAt },
      },
      { ...prefix, [RESOLUTION_DUE_AT]: dueAt, [CREATED_AT]: { $gt: createdAt } },
      { ...prefix, [RESOLUTION_DUE_AT]: dueAt, [CREATED_AT]: createdAt, [ID]: { $gt: cursorId } },
    ];

    return {
      $and: [baseFilter, { [EFFECTIVE_PRIORITY_SCORE]: { $lte: after.effectivePriorityScore } }, { $or: branches }],
    };
  }

  public static toDomain(raw: SupportTicketDocument): SupportTicket {
    const assignment: TicketAssignmentSnapshot = {
      status: raw.assignment.status,
      assignedTo: raw.assignment.assignedTo ?? null,
      assignedAt: raw.assignment.assignedAt ? new Date(raw.assignment.assignedAt) : null,
      assignmentMethod: raw.assignment.assignmentMethod ?? null,
      assignedBy: raw.assignment.assignedBy ?? null,
      capacityOverridden: raw.assignment.capacityOverridden ?? false,
    };

    const classification: SupportTicketClassification = {
      status: raw.classification.status,
      topic: raw.classification.topic ?? null,
      category: raw.classification.category ?? null,
      routingPool: raw.classification.routingPool ?? null,
      confidence: raw.classification.confidence ?? null,
      safetyScore: raw.classification.safetyScore ?? null,
      urgentScore: raw.classification.urgentScore ?? null,
      severityScore: raw.classification.severityScore ?? null,
      hintCategory: raw.classification.hintCategory ?? null,
      triagedByAdminId: raw.classification.triagedByAdminId ?? null,
      triagedAt: raw.classification.triagedAt ? new Date(raw.classification.triagedAt) : null,
    };

    const sla: SupportTicketSla = {
      firstResponseDueAt: new Date(raw.sla.firstResponseDueAt),
      resolutionDueAt: new Date(raw.sla.resolutionDueAt),
      firstRespondedAt: raw.sla.firstRespondedAt ? new Date(raw.sla.firstRespondedAt) : null,
      slaBreached: raw.sla.slaBreached ?? false,
      slaFlags: {
        firstResponseBreachedAt: raw.sla.slaFlags?.firstResponseBreachedAt
          ? new Date(raw.sla.slaFlags.firstResponseBreachedAt)
          : null,
        resolutionBreachedAt: raw.sla.slaFlags?.resolutionBreachedAt
          ? new Date(raw.sla.slaFlags.resolutionBreachedAt)
          : null,
        agedAt: raw.sla.slaFlags?.agedAt ? new Date(raw.sla.slaFlags.agedAt) : null,
      },
    };

    const relatedEntityRef: SupportTicketRelatedEntityRef | null = raw.relatedEntityRef
      ? { entityType: raw.relatedEntityRef.entityType, entityId: raw.relatedEntityRef.entityId }
      : null;

    return SupportTicket.restore({
      id: raw._id.toString(),
      ticketCode: raw.ticketCode,
      userId: raw.userId ?? null,
      requesterEmail: raw.requesterEmail,
      submissionChannel: raw.submissionChannel,
      idempotencyKey: raw.idempotencyKey,
      parentTicketId: raw.parentTicketId ?? null,
      relatedEntityRef,
      subject: raw.subject,
      description: raw.description,
      status: raw.status,
      assignment,
      classification,
      priority: raw.priority,
      effectivePriorityScore: raw.effectivePriorityScore,
      isEscalated: raw.isEscalated ?? false,
      sla,
      resolutionSummary: raw.resolutionSummary ?? null,
      messageCount: raw.messageCount ?? 1,
      lastMessageAt: new Date(raw.lastMessageAt),
      resolvedAt: raw.resolvedAt ? new Date(raw.resolvedAt) : null,
      reopenedAt: raw.reopenedAt ? new Date(raw.reopenedAt) : null,
      closedAt: raw.closedAt ? new Date(raw.closedAt) : null,
      version: raw.version,
      createdAt: new Date(raw.createdAt),
      updatedAt: new Date(raw.updatedAt),
    });
  }

  public static toDomainList(documents: SupportTicketDocument[]): SupportTicket[] {
    return documents.map((doc) => SupportTicketPersistenceMapper.toDomain(doc));
  }

  public static toPersistence(entity: SupportTicket): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      ticketCode: snapshot.ticketCode,
      userId: snapshot.userId,
      requesterEmail: snapshot.requesterEmail,
      submissionChannel: snapshot.submissionChannel,
      idempotencyKey: snapshot.idempotencyKey,
      parentTicketId: snapshot.parentTicketId,
      relatedEntityRef: snapshot.relatedEntityRef,
      subject: snapshot.subject,
      description: snapshot.description,
      status: snapshot.status,
      assignment: snapshot.assignment,
      classification: snapshot.classification,
      priority: snapshot.priority,
      effectivePriorityScore: snapshot.effectivePriorityScore,
      isEscalated: snapshot.isEscalated,
      sla: snapshot.sla,
      resolutionSummary: snapshot.resolutionSummary,
      messageCount: snapshot.messageCount,
      lastMessageAt: snapshot.lastMessageAt,
      resolvedAt: snapshot.resolvedAt,
      reopenedAt: snapshot.reopenedAt,
      closedAt: snapshot.closedAt,
      version: snapshot.version,
    };
  }

  public static toCreatePersistence(entity: SupportTicket): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      ...(snapshot.id ? { _id: snapshot.id } : {}),
      ...SupportTicketPersistenceMapper.toPersistence(entity),
    };
  }

  public static toOptimisticUpdateFields(entity: SupportTicket): Record<string, unknown> {
    const data = SupportTicketPersistenceMapper.toPersistence(entity);
    delete data.version;
    return data;
  }

  public static toAssignmentUpdateFields(entity: SupportTicket): { assignment: TicketAssignmentSnapshot } {
    return { assignment: entity.assignment.toJSON() };
  }
}
