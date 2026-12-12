import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import { ClassificationSource, SupportRoutingPoolKey } from '../../domain/enums/support.enums';
import { ClassifyTicketResult } from '../../domain/interfaces/support-classification.types';
import { SupportTicketPage, SupportTicketSlaBreachChanges } from '../../domain/interfaces/support-ticket.types';
import {
  AdminSupportRequesterSummaryResponseDto,
  AdminSupportTicketDetailResponseDto,
  AdminSupportQueueItemResponseDto,
  PaginatedAdminSupportQueueResponseDto,
  PaginatedSupportTicketResponseDto,
  SupportTicketDetailResponseDto,
  SupportTicketSlaResponseDto,
  SupportTicketSummaryResponseDto,
} from '../dtos/support-ticket-response.dto';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { ManualSupportTicketAssignmentResult } from '../interfaces/assign-support-ticket-manually.use-case.interface';
import { SupportTicketSlaCheckResult } from '../interfaces/check-support-ticket-sla.use-case.interface';

export class SupportTicketDtoMapper {
  public static toSummaryResponseDto(ticket: SupportTicket): SupportTicketSummaryResponseDto {
    return {
      id: ticket.id ?? '',
      ticketCode: ticket.ticketCode,
      subject: ticket.subject,
      status: ticket.status,
      priority: ticket.priority,
      category: ticket.classification.category,
      isEscalated: ticket.isEscalated,
      messageCount: ticket.messageCount,
      lastMessageAt: ticket.lastMessageAt,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  public static toSummaryResponseDtoList(tickets: readonly SupportTicket[]): SupportTicketSummaryResponseDto[] {
    return tickets.map((ticket) => SupportTicketDtoMapper.toSummaryResponseDto(ticket));
  }

  public static toPaginatedSummaryResponseDto(
    page: SupportTicketPage<SupportTicket>,
  ): PaginatedSupportTicketResponseDto {
    return {
      items: SupportTicketDtoMapper.toSummaryResponseDtoList(page.items),
      total: page.total,
      page: page.page,
      limit: page.limit,
      totalPages: page.totalPages,
    };
  }

  public static toDetailResponseDto(ticket: SupportTicket): SupportTicketDetailResponseDto {
    return {
      ...SupportTicketDtoMapper.toSummaryResponseDto(ticket),
      description: ticket.description,
      parentTicketId: ticket.parentTicketId,
      relatedEntityRef: ticket.relatedEntityRef,
      resolutionSummary: ticket.resolutionSummary,
      resolvedAt: ticket.resolvedAt,
      reopenedAt: ticket.reopenedAt,
      closedAt: ticket.closedAt,
      sla: SupportTicketDtoMapper._toSlaResponseDto(ticket),
    };
  }

  public static toAdminQueueItemResponseDto(ticket: SupportTicket): AdminSupportQueueItemResponseDto {
    return {
      ...SupportTicketDtoMapper.toSummaryResponseDto(ticket),
      classificationStatus: ticket.classification.status,
      topic: ticket.classification.topic,
      routingPool: ticket.classification.routingPool,
      assignedTo: ticket.assignment.assignedTo,
      sla: SupportTicketDtoMapper._toSlaResponseDto(ticket),
    };
  }

  public static toAdminQueueItemResponseDtoList(tickets: readonly SupportTicket[]): AdminSupportQueueItemResponseDto[] {
    return tickets.map((ticket) => SupportTicketDtoMapper.toAdminQueueItemResponseDto(ticket));
  }

  public static toPaginatedAdminQueueResponseDto(
    page: SupportTicketPage<SupportTicket>,
  ): PaginatedAdminSupportQueueResponseDto {
    return {
      items: SupportTicketDtoMapper.toAdminQueueItemResponseDtoList(page.items),
      total: page.total,
      page: page.page,
      limit: page.limit,
      totalPages: page.totalPages,
    };
  }

  public static toAdminDetailResponseDto(
    ticket: SupportTicket,
    requester: AdminSupportRequesterSummaryResponseDto,
  ): AdminSupportTicketDetailResponseDto {
    const classification = ticket.classification;
    return {
      ...SupportTicketDtoMapper.toDetailResponseDto(ticket),
      requester: {
        userId: requester.userId,
        email: requester.email,
        accountStatus: requester.accountStatus,
      },
      assignment: ticket.assignment.toJSON(),
      classification: {
        status: classification.status,
        topic: classification.topic,
        category: classification.category,
        routingPool: classification.routingPool,
        confidence: classification.confidence,
        triagedByAdminId: classification.triagedByAdminId,
        triagedAt: classification.triagedAt,
      },
    };
  }

  private static _toSlaResponseDto(ticket: SupportTicket): SupportTicketSlaResponseDto {
    const sla = ticket.sla;
    return {
      firstResponseDueAt: sla.firstResponseDueAt,
      resolutionDueAt: sla.resolutionDueAt,
      firstRespondedAt: sla.firstRespondedAt,
      slaBreached: sla.slaBreached,
    };
  }

  public static toManualAssignmentResult(ticket: SupportTicket): ManualSupportTicketAssignmentResult {
    return { ticketId: ticket.id ?? '', assignment: ticket.assignment.toJSON(), version: ticket.version };
  }

  public static toLifecycleResult(
    ticket: SupportTicket,
    drainPool: SupportRoutingPoolKey | null,
  ): SupportTicketLifecycleResult {
    return {
      ticketId: ticket.id ?? '',
      status: ticket.status,
      assignment: ticket.assignment.toJSON(),
      version: ticket.version,
      drainPool,
    };
  }

  public static toClassificationResult(
    ticket: SupportTicket,
    requiresSupervisorAlert: boolean,
    source: ClassificationSource | null,
  ): ClassifyTicketResult {
    return {
      ticketId: ticket.id ?? '',
      classificationStatus: ticket.classification.status,
      topic: ticket.classification.topic,
      category: ticket.classification.category,
      routingPool: ticket.classification.routingPool,
      roundRobinPool: ticket.getRoundRobinRoutingPool(),
      priority: ticket.priority,
      isEscalated: ticket.isEscalated,
      requiresSupervisorAlert,
      source,
    };
  }

  public static toSlaCheckResult(
    ticket: SupportTicket,
    breaches: SupportTicketSlaBreachChanges,
    priorityAged: boolean,
  ): SupportTicketSlaCheckResult {
    return {
      ticketId: ticket.id ?? '',
      version: ticket.version,
      firstResponseBreached: breaches.firstResponseBreached,
      resolutionBreached: breaches.resolutionBreached,
      priorityAged,
    };
  }
}
