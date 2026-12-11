import { QueryFilter } from 'mongoose';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import {
  SupportTicketClassification,
  SupportTicketRelatedEntityRef,
  SupportTicketSla,
} from '../../../domain/interfaces/support-ticket.types';
import { TicketAssignmentSnapshot } from '../../../domain/interfaces/ticket-assignment.types';
import { SupportRoundRobinEligibilityVO } from '../../../domain/value-objects/support-round-robin-eligibility.vo';
import { SupportTicketDocument } from '../schemas/support-ticket.schema';

export class SupportTicketPersistenceMapper {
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

  public static toOptimisticUpdateFields(entity: SupportTicket): Record<string, unknown> {
    const data = SupportTicketPersistenceMapper.toPersistence(entity);
    delete data.version;
    return data;
  }

  public static toAssignmentUpdateFields(entity: SupportTicket): { assignment: TicketAssignmentSnapshot } {
    return { assignment: entity.assignment.toJSON() };
  }
}
